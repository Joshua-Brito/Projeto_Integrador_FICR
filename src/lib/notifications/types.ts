import type { StatusEnvioNotificacao, TipoNotificacao } from "@/types";

/**
 * Contrato extensível de notificação.
 * Atualmente atendido por e-mail via Resend; preparado para plugar novos
 * provedores (SMS / WhatsApp) sem alterar os fluxos de negócio (RF03).
 */
export interface NotificationDispatchInput {
  to: string;
  subject: string;
  text: string;
  html?: string;
  tipo: TipoNotificacao;
}

export interface NotificationDispatchResult {
  statusEnvio: StatusEnvioNotificacao;
  fallback: boolean;
  providerId?: string;
  errorMessage?: string;
}

export interface NotificationProvider {
  readonly channel: TipoNotificacao;
  send(input: NotificationDispatchInput): Promise<NotificationDispatchResult>;
}
