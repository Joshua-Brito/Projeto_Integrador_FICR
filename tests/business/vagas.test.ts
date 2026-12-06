import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  shouldLockVagaAsFilled,
  syncVagaFilledStatus,
} from "@/lib/business/vagas";

function createMockSupabaseForVaga(options: {
  quantidadeVagas: number;
  statusVaga: "Aberta" | "Preenchida" | "Encerrada";
  approvedCount: number;
}) {
  const updateEqMock = vi.fn().mockResolvedValue({ error: null });
  const updateMock = vi.fn(() => ({ eq: updateEqMock }));

  const supabase = {
    from: vi.fn((table: string) => {
      if (table === "vaga") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              single: vi.fn().mockResolvedValue({
                data: {
                  id_vaga: 10,
                  quantidade_vagas: options.quantidadeVagas,
                  status_vaga: options.statusVaga,
                },
                error: null,
              }),
            })),
          })),
          update: updateMock,
        };
      }

      if (table === "status") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              single: vi.fn().mockResolvedValue({
                data: { id_status: 2 },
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
              eq: vi.fn().mockResolvedValue({
                count: options.approvedCount,
                error: null,
              }),
            })),
          })),
        };
      }

      throw new Error(`Tabela inesperada no mock: ${table}`);
    }),
  } as unknown as SupabaseClient;

  return { supabase, updateMock, updateEqMock };
}

describe("RN03 — Bloqueio automático de vaga preenchida (src/lib/business/vagas.ts)", () => {
  it("shouldLockVagaAsFilled identifica corretamente o limite de vagas", () => {
    expect(shouldLockVagaAsFilled(0, 3)).toBe(false);
    expect(shouldLockVagaAsFilled(2, 3)).toBe(false);
    expect(shouldLockVagaAsFilled(3, 3)).toBe(true);
    expect(shouldLockVagaAsFilled(4, 3)).toBe(true);
    expect(shouldLockVagaAsFilled(1, 0)).toBe(false);
  });

  it("marca automaticamente a vaga como 'Preenchida' quando aprovados atingem quantidade_vagas", async () => {
    const { supabase, updateMock, updateEqMock } = createMockSupabaseForVaga({
      quantidadeVagas: 2,
      statusVaga: "Aberta",
      approvedCount: 2,
    });

    const result = await syncVagaFilledStatus(supabase, 10);

    expect(result.foiBloqueadaAutomaticamente).toBe(true);
    expect(result.statusAnterior).toBe("Aberta");
    expect(result.statusAtual).toBe("Preenchida");
    expect(updateMock).toHaveBeenCalledWith({ status_vaga: "Preenchida" });
    expect(updateEqMock).toHaveBeenCalledWith("id_vaga", 10);
  });

  it("mantém a vaga como 'Aberta' enquanto houver vagas disponíveis", async () => {
    const { supabase, updateMock } = createMockSupabaseForVaga({
      quantidadeVagas: 3,
      statusVaga: "Aberta",
      approvedCount: 2,
    });

    const result = await syncVagaFilledStatus(supabase, 10);

    expect(result.foiBloqueadaAutomaticamente).toBe(false);
    expect(result.statusAtual).toBe("Aberta");
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("não executa update redundante quando a vaga já está 'Preenchida'", async () => {
    const { supabase, updateMock } = createMockSupabaseForVaga({
      quantidadeVagas: 1,
      statusVaga: "Preenchida",
      approvedCount: 1,
    });

    const result = await syncVagaFilledStatus(supabase, 10);

    expect(result.foiBloqueadaAutomaticamente).toBe(false);
    expect(result.statusAtual).toBe("Preenchida");
    expect(updateMock).not.toHaveBeenCalled();
  });
});
