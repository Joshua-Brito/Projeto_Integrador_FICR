import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// Mocks controlados para testar RBAC e Cron Job isoladamente sem depender de banco externo
const mockCreateClient = vi.fn();
const mockCreateAdminClient = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: () => mockCreateClient(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => mockCreateAdminClient(),
}));

import {
  requireAuth,
  requireOng,
  requireVoluntario,
} from "@/lib/auth/rbac";
import { GET as getCronSla } from "@/app/api/cron/sla-candidaturas/route";
import { HttpError } from "@/lib/http";

function buildSessionSupabaseMock(config: {
  user: { id: string; email: string } | null;
  ong?: Record<string, unknown> | null;
  voluntario?: Record<string, unknown> | null;
}) {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: config.user },
        error: null,
      }),
    },
    from: vi.fn((table: string) => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn().mockResolvedValue({
            data: table === "ong" ? (config.ong ?? null) : (config.voluntario ?? null),
            error: null,
          }),
        })),
      })),
    })),
  };
}

describe("RNF03 — Segurança RBAC (requireAuth, requireOng, requireVoluntario)", () => {
  it("bloqueia usuário não autenticado com HTTP 401", async () => {
    mockCreateClient.mockResolvedValue(
      buildSessionSupabaseMock({ user: null })
    );

    await expect(requireAuth()).rejects.toMatchObject({
      status: 401,
    });
  });

  it("bloqueia Voluntário tentando acessar recurso exclusivo de ONG com HTTP 403", async () => {
    mockCreateClient.mockResolvedValue(
      buildSessionSupabaseMock({
        user: { id: "user-vol-1", email: "ana@exemplo.com" },
        ong: null,
        voluntario: { id_voluntario: 1, user_id: "user-vol-1", nome: "Ana" },
      })
    );

    await expect(requireOng()).rejects.toBeInstanceOf(HttpError);
    await expect(requireOng()).rejects.toMatchObject({ status: 403 });

    const volContext = await requireVoluntario();
    expect(volContext.role).toBe("voluntario");
    expect(volContext.voluntario.id_voluntario).toBe(1);
  });

  it("bloqueia ONG tentando acessar recurso exclusivo de Voluntário com HTTP 403", async () => {
    mockCreateClient.mockResolvedValue(
      buildSessionSupabaseMock({
        user: { id: "user-ong-1", email: "contato@ong.org" },
        ong: { id_ong: 1, user_id: "user-ong-1", nome: "Mãos Solidárias" },
        voluntario: null,
      })
    );

    await expect(requireVoluntario()).rejects.toMatchObject({ status: 403 });

    const ongContext = await requireOng();
    expect(ongContext.role).toBe("ong");
    expect(ongContext.ong.id_ong).toBe(1);
  });
});

describe("RN02 — Proteção e execução do Cron Job /api/cron/sla-candidaturas", () => {
  const originalCronSecret = process.env.CRON_SECRET;

  beforeEach(() => {
    vi.spyOn(console, "info").mockImplementation(() => {});
  });

  afterEach(() => {
    if (originalCronSecret !== undefined) {
      process.env.CRON_SECRET = originalCronSecret;
    } else {
      delete process.env.CRON_SECRET;
    }
  });

  it("retorna 500 se CRON_SECRET não estiver configurado", async () => {
    delete process.env.CRON_SECRET;
    const req = new NextRequest("http://localhost:3000/api/cron/sla-candidaturas");
    const res = await getCronSla(req);
    expect(res.status).toBe(500);
  });

  it("retorna 401 se o header Authorization estiver ausente ou incorreto", async () => {
    process.env.CRON_SECRET = "segredo-super-forte";

    const reqSemHeader = new NextRequest(
      "http://localhost:3000/api/cron/sla-candidaturas"
    );
    expect((await getCronSla(reqSemHeader)).status).toBe(401);

    const reqTokenErrado = new NextRequest(
      "http://localhost:3000/api/cron/sla-candidaturas",
      {
        headers: { authorization: "Bearer token-invalido" },
      }
    );
    expect((await getCronSla(reqTokenErrado)).status).toBe(401);
  });

  it("executa com token válido e pula candidaturas já alertadas (idempotência)", async () => {
    process.env.CRON_SECRET = "segredo-super-forte";
    delete process.env.RESEND_API_KEY;

    const insertNotifMock = vi.fn().mockResolvedValue({ error: null });

    mockCreateAdminClient.mockReturnValue({
      from: vi.fn((table: string) => {
        if (table === "status") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                single: vi.fn().mockResolvedValue({
                  data: { id_status: 1 },
                  error: null,
                }),
              })),
            })),
          };
        }

        if (table === "candidatura") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                returns: vi.fn().mockResolvedValue({
                  data: [
                    {
                      id_candidatura: 101,
                      data_inscricao: "2026-03-01T10:00:00Z", // vencida (> 7 dias úteis)
                      voluntario: { nome: "Carlos" },
                      vaga: {
                        id_vaga: 2,
                        titulo: "Triagem de Cestas",
                        ong: {
                          id_ong: 1,
                          nome: "Instituto Mãos Solidárias",
                          email: "contato@maossolidarias.org.br",
                        },
                      },
                    },
                    {
                      id_candidatura: 102,
                      data_inscricao: "2026-03-01T10:00:00Z", // vencida mas já alertada
                      voluntario: { nome: "Ana" },
                      vaga: {
                        id_vaga: 2,
                        titulo: "Triagem de Cestas",
                        ong: {
                          id_ong: 1,
                          nome: "Instituto Mãos Solidárias",
                          email: "contato@maossolidarias.org.br",
                        },
                      },
                    },
                  ],
                  error: null,
                }),
              })),
            })),
          };
        }

        if (table === "notificacao") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                in: vi.fn().mockResolvedValue({
                  data: [{ candidatura_id_candidatura: 102 }],
                  error: null,
                }),
              })),
            })),
            insert: insertNotifMock,
          };
        }

        throw new Error(`Tabela inesperada: ${table}`);
      }),
    });

    const req = new NextRequest(
      "http://localhost:3000/api/cron/sla-candidaturas",
      {
        headers: { authorization: "Bearer segredo-super-forte" },
      }
    );

    const res = await getCronSla(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.checked).toBe(2);
    expect(body.breached).toBe(2);
    expect(body.alertsSent).toBe(1);
    expect(body.skippedAlreadyAlerted).toBe(1);
    expect(insertNotifMock).toHaveBeenCalledTimes(1);
  });
});
