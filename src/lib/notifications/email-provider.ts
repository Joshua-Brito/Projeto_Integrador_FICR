import { Resend } from "resend";
import type {
  NotificationDispatchInput,
  NotificationDispatchResult,
  NotificationProvider,
} from "@/lib/notifications/types";

const DEFAULT_FROM_EMAIL = "Rede Conecta Voluntários <onboarding@resend.dev>";

function hasValidResendApiKey(apiKey: string | undefined): apiKey is string {
  if (!apiKey) return false;
  const trimmed = apiKey.trim();
  if (!trimmed) return false;
  // Evita tentar chamar a API real com o placeholder do .env.example
  if (trimmed.includes("sua_chave_resend")) return false;
  return true;
}

/**
 * Provedor de envio de e-mails via Resend com fallback seguro para ambiente local.
 *
 * Quando `RESEND_API_KEY` não está configurada:
 * - Registra o conteúdo completo do e-mail no console do servidor;
 * - Retorna `fallback: true` e `statusEnvio: "Pendente"` para registro auditável
 *   na tabela `public.notificacao`, sem interromper o fluxo do usuário.
 */
export class ResendEmailProvider implements NotificationProvider {
  readonly channel = "email" as const;

  async send(
    input: NotificationDispatchInput
  ): Promise<NotificationDispatchResult> {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM_EMAIL;

    if (!hasValidResendApiKey(apiKey)) {
      console.info(
        "[NOTIFICACAO][FALLBACK LOCAL] RESEND_API_KEY não configurada — e-mail simulado:",
        {
          tipo: input.tipo,
          from,
          to: input.to,
          subject: input.subject,
          text: input.text,
        }
      );

      return {
        statusEnvio: "Pendente",
        fallback: true,
      };
    }

    try {
      const resend = new Resend(apiKey);
      const { data, error } = await resend.emails.send({
        from,
        to: input.to,
        subject: input.subject,
        text: input.text,
        html: input.html,
      });

      if (error) {
        console.error("[NOTIFICACAO][RESEND ERROR]", error);
        return {
          statusEnvio: "Falha",
          fallback: false,
          errorMessage: error.message,
        };
      }

      return {
        statusEnvio: "Enviada",
        fallback: false,
        providerId: data?.id,
      };
    } catch (error) {
      console.error("[NOTIFICACAO][RESEND EXCEPTION]", error);
      return {
        statusEnvio: "Falha",
        fallback: false,
        errorMessage:
          error instanceof Error ? error.message : "Erro ao enviar e-mail.",
      };
    }
  }
}

export const emailProvider = new ResendEmailProvider();
