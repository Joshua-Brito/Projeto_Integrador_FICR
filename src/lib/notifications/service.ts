import type { SupabaseClient } from "@supabase/supabase-js";
import { emailProvider } from "@/lib/notifications/email-provider";
import type { NotificationDispatchResult } from "@/lib/notifications/types";
import type { StatusCandidatura, TipoNotificacao } from "@/types";

interface PersistAndDispatchParams {
  supabaseAdmin: SupabaseClient;
  candidaturaId: number;
  to: string;
  subject: string;
  mensagem: string;
  tipo: TipoNotificacao;
}

/**
 * Escapa caracteres HTML básicos para montar corpos de e-mail seguros.
 */
function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildSimpleEmailHtml(subject: string, mensagem: string): string {
  return `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a; max-width: 600px;">
      <h2 style="color: #0f766e; margin-bottom: 12px;">${escapeHtml(subject)}</h2>
      <p style="margin: 0 0 16px;">${escapeHtml(mensagem).replaceAll("\n", "<br />")}</p>
      <hr style="border: none; border-top: 1px solid #cbd5e1; margin: 20px 0;" />
      <p style="font-size: 12px; color: #475569;">
        Rede Conecta Voluntários — Comunicação transparente entre ONGs e voluntários.
      </p>
    </div>
  `.trim();
}

/**
 * Dispara a notificação pelo provedor configurado (Resend ou fallback local)
 * e persiste o log auditável na tabela `public.notificacao`.
 */
async function dispatchAndRecord(
  params: PersistAndDispatchParams
): Promise<NotificationDispatchResult> {
  const result = await emailProvider.send({
    to: params.to,
    subject: params.subject,
    text: params.mensagem,
    html: buildSimpleEmailHtml(params.subject, params.mensagem),
    tipo: params.tipo,
  });

  const { error } = await params.supabaseAdmin.from("notificacao").insert({
    mensagem: params.mensagem,
    tipo: params.tipo,
    status_envio: result.statusEnvio,
    candidatura_id_candidatura: params.candidaturaId,
  });

  if (error) {
    console.error("[NOTIFICACAO][DB INSERT ERROR]", error);
  }

  return result;
}

/**
 * RN01 — Confirmação imediata de recebimento da candidatura para o voluntário.
 */
export async function notifyCandidaturaRecebida(params: {
  supabaseAdmin: SupabaseClient;
  candidaturaId: number;
  voluntarioNome: string;
  voluntarioEmail: string;
  vagaTitulo: string;
  ongNome: string;
}) {
  const subject = `Candidatura recebida: ${params.vagaTitulo}`;
  const mensagem =
    `Olá, ${params.voluntarioNome}! Recebemos sua candidatura para a vaga "${params.vagaTitulo}" na instituição ${params.ongNome}. ` +
    `A ONG tem até 7 dias úteis para analisar seu perfil e atualizar o status. Você será avisado(a) automaticamente a cada atualização.`;

  return dispatchAndRecord({
    supabaseAdmin: params.supabaseAdmin,
    candidaturaId: params.candidaturaId,
    to: params.voluntarioEmail,
    subject,
    mensagem,
    tipo: "email",
  });
}

/**
 * RF03 — Notificação automática ao voluntário a cada mudança de status.
 */
export async function notifyMudancaStatusCandidatura(params: {
  supabaseAdmin: SupabaseClient;
  candidaturaId: number;
  voluntarioNome: string;
  voluntarioEmail: string;
  vagaTitulo: string;
  ongNome: string;
  novoStatus: StatusCandidatura;
  observacao?: string | null;
}) {
  const subject = `Atualização da sua candidatura: ${params.vagaTitulo}`;
  const detalheObservacao = params.observacao?.trim()
    ? `\nMensagem da ONG: "${params.observacao.trim()}"`
    : "";

  const mensagem =
    `Olá, ${params.voluntarioNome}! O status da sua candidatura para a vaga "${params.vagaTitulo}" (${params.ongNome}) foi atualizado para "${params.novoStatus}".` +
    detalheObservacao;

  return dispatchAndRecord({
    supabaseAdmin: params.supabaseAdmin,
    candidaturaId: params.candidaturaId,
    to: params.voluntarioEmail,
    subject,
    mensagem,
    tipo: "email",
  });
}

/**
 * RN02 — Alerta automático para a ONG quando uma candidatura ultrapassa 7 dias úteis em "Em análise".
 */
export async function notifyAlertaSlaVencido(params: {
  supabaseAdmin: SupabaseClient;
  candidaturaId: number;
  ongNome: string;
  ongEmail: string;
  vagaTitulo: string;
  voluntarioNome: string;
  diasUteisDecorridos: number;
}) {
  const subject = `[Alerta SLA] Candidatura aguardando resposta há ${params.diasUteisDecorridos} dias úteis`;
  const mensagem =
    `Olá, ${params.ongNome}! A candidatura #${params.candidaturaId} de ${params.voluntarioNome} para a vaga "${params.vagaTitulo}" ` +
    `está com status "Em análise" há ${params.diasUteisDecorridos} dias úteis (prazo SLA: 7 dias úteis). ` +
    `Acesse o painel da ONG para aprovar, rejeitar ou colocar o(a) voluntário(a) em fila de espera.`;

  return dispatchAndRecord({
    supabaseAdmin: params.supabaseAdmin,
    candidaturaId: params.candidaturaId,
    to: params.ongEmail,
    subject,
    mensagem,
    tipo: "alerta_sla",
  });
}
