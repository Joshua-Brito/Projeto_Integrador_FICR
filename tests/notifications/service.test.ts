import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  notifyAlertaSlaVencido,
  notifyCandidaturaRecebida,
  notifyMudancaStatusCandidatura,
} from "@/lib/notifications/service";

function createNotificationMockSupabase() {
  const insertMock = vi.fn().mockResolvedValue({ error: null });
  const supabaseAdmin = {
    from: vi.fn((table: string) => {
      if (table !== "notificacao") {
        throw new Error(`Esperado acesso apenas à tabela notificacao, recebeu ${table}`);
      }
      return { insert: insertMock };
    }),
  } as unknown as SupabaseClient;

  return { supabaseAdmin, insertMock };
}

describe("RN01, RF03 e RN02 — Camada de Notificações (Resend + fallback local)", () => {
  const originalResendKey = process.env.RESEND_API_KEY;

  beforeEach(() => {
    delete process.env.RESEND_API_KEY;
    vi.spyOn(console, "info").mockImplementation(() => {});
  });

  afterEach(() => {
    if (originalResendKey !== undefined) {
      process.env.RESEND_API_KEY = originalResendKey;
    } else {
      delete process.env.RESEND_API_KEY;
    }
  });

  it("RN01: envia confirmação imediata (fallback local) e grava log na tabela notificacao", async () => {
    const { supabaseAdmin, insertMock } = createNotificationMockSupabase();

    const result = await notifyCandidaturaRecebida({
      supabaseAdmin,
      candidaturaId: 42,
      voluntarioNome: "Ana Beatriz",
      voluntarioEmail: "ana@exemplo.com",
      vagaTitulo: "Cozinha Comunitária",
      ongNome: "Instituto Mãos Solidárias",
    });

    expect(result.fallback).toBe(true);
    expect(result.statusEnvio).toBe("Pendente");
    expect(insertMock).toHaveBeenCalledTimes(1);
    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        tipo: "email",
        status_envio: "Pendente",
        candidatura_id_candidatura: 42,
      })
    );
  });

  it("RF03: registra notificação automática ao voluntário com observação da ONG na mudança de status", async () => {
    const { supabaseAdmin, insertMock } = createNotificationMockSupabase();

    const result = await notifyMudancaStatusCandidatura({
      supabaseAdmin,
      candidaturaId: 42,
      voluntarioNome: "Ana Beatriz",
      voluntarioEmail: "ana@exemplo.com",
      vagaTitulo: "Cozinha Comunitária",
      ongNome: "Instituto Mãos Solidárias",
      novoStatus: "Aprovada",
      observacao: "Nos encontramos sábado às 07h30!",
    });

    expect(result.fallback).toBe(true);
    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        tipo: "email",
        candidatura_id_candidatura: 42,
        mensagem: expect.stringContaining('atualizado para "Aprovada"'),
      })
    );
  });

  it("RN02: grava alerta de SLA vencido com tipo 'alerta_sla' para evitar reenvio duplicado", async () => {
    const { supabaseAdmin, insertMock } = createNotificationMockSupabase();

    await notifyAlertaSlaVencido({
      supabaseAdmin,
      candidaturaId: 99,
      ongNome: "Instituto Mãos Solidárias",
      ongEmail: "contato@maossolidarias.org.br",
      vagaTitulo: "Triagem de Cestas",
      voluntarioNome: "Carlos Eduardo",
      diasUteisDecorridos: 9,
    });

    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        tipo: "alerta_sla",
        status_envio: "Pendente",
        candidatura_id_candidatura: 99,
        mensagem: expect.stringContaining("9 dias úteis"),
      })
    );
  });

  it("ativa fallback seguro também quando RESEND_API_KEY contém o placeholder do .env.example", async () => {
    process.env.RESEND_API_KEY = "re_sua_chave_resend_aqui";
    const { supabaseAdmin } = createNotificationMockSupabase();

    const result = await notifyCandidaturaRecebida({
      supabaseAdmin,
      candidaturaId: 7,
      voluntarioNome: "Carlos",
      voluntarioEmail: "carlos@exemplo.com",
      vagaTitulo: "Reforço Escolar",
      ongNome: "Associação Educar",
    });

    expect(result.fallback).toBe(true);
    expect(result.statusEnvio).toBe("Pendente");
  });
});
