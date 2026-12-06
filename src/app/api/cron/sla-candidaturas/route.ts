import { timingSafeEqual } from "crypto";
import { type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  countBusinessDays,
  isSlaBreached,
  SLA_DIAS_UTEIS,
} from "@/lib/business/sla";
import { notifyAlertaSlaVencido } from "@/lib/notifications/service";
import { handleRouteError, HttpError, jsonOk } from "@/lib/http";

interface PendingCandidaturaRow {
  id_candidatura: number;
  data_inscricao: string;
  voluntario: {
    nome: string;
  } | null;
  vaga: {
    id_vaga: number;
    titulo: string;
    ong: {
      id_ong: number;
      nome: string;
      email: string;
    } | null;
  } | null;
}

/**
 * Valida o header `Authorization: Bearer <CRON_SECRET>` em tempo constante
 * para proteger a rotina agendada contra execuções não autorizadas.
 */
function assertCronAuthorized(request: NextRequest) {
  const configuredSecret = process.env.CRON_SECRET?.trim();
  if (!configuredSecret) {
    throw new HttpError(
      500,
      "CRON_SECRET não configurado nas variáveis de ambiente do servidor."
    );
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const expectedHeader = `Bearer ${configuredSecret}`;

  const providedBuf = Buffer.from(authHeader);
  const expectedBuf = Buffer.from(expectedHeader);

  if (
    providedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(providedBuf, expectedBuf)
  ) {
    throw new HttpError(401, "Token de autorização do Cron Job inválido.");
  }
}

async function runSlaCheck(request: NextRequest) {
  try {
    assertCronAuthorized(request);

    const supabaseAdmin = createAdminClient();

    const { data: statusEmAnalise, error: statusError } = await supabaseAdmin
      .from("status")
      .select("id_status")
      .eq("descricao", "Em análise")
      .single();

    if (statusError || !statusEmAnalise) {
      throw new HttpError(
        500,
        "Status padrão 'Em análise' não encontrado no banco de dados."
      );
    }

    const { data: pendentes, error: queryError } = await supabaseAdmin
      .from("candidatura")
      .select(
        `
        id_candidatura,
        data_inscricao,
        voluntario (
          nome
        ),
        vaga (
          id_vaga,
          titulo,
          ong (
            id_ong,
            nome,
            email
          )
        )
      `
      )
      .eq("status_id_status", statusEmAnalise.id_status)
      .returns<PendingCandidaturaRow[]>();

    if (queryError) {
      throw queryError;
    }

    const now = new Date();
    const vencidas = (pendentes ?? []).filter((item) =>
      isSlaBreached(item.data_inscricao, now, SLA_DIAS_UTEIS)
    );

    if (vencidas.length === 0) {
      return jsonOk({
        checked: (pendentes ?? []).length,
        slaDiasUteis: SLA_DIAS_UTEIS,
        breached: 0,
        alertsSent: 0,
        skippedAlreadyAlerted: 0,
        detalhes: [],
      });
    }

    // Evita reenviar alerta duplicado para a mesma candidatura
    const vencidasIds = vencidas.map((c) => c.id_candidatura);
    const { data: alertasExistentes, error: notifQueryError } =
      await supabaseAdmin
        .from("notificacao")
        .select("candidatura_id_candidatura")
        .eq("tipo", "alerta_sla")
        .in("candidatura_id_candidatura", vencidasIds);

    if (notifQueryError) {
      throw notifQueryError;
    }

    const jaAlertadas = new Set(
      (alertasExistentes ?? []).map((n) => n.candidatura_id_candidatura)
    );

    let alertsSent = 0;
    let skippedAlreadyAlerted = 0;
    const detalhes: Array<{
      id_candidatura: number;
      ong_email: string;
      dias_uteis_decorridos: number;
      status_envio: string;
      fallback: boolean;
    }> = [];

    for (const item of vencidas) {
      if (jaAlertadas.has(item.id_candidatura)) {
        skippedAlreadyAlerted += 1;
        continue;
      }

      const ong = item.vaga?.ong;
      if (!ong || !item.vaga) {
        continue;
      }

      const diasUteisDecorridos = countBusinessDays(
        new Date(item.data_inscricao),
        now
      );

      const dispatch = await notifyAlertaSlaVencido({
        supabaseAdmin,
        candidaturaId: item.id_candidatura,
        ongNome: ong.nome,
        ongEmail: ong.email,
        vagaTitulo: item.vaga.titulo,
        voluntarioNome: item.voluntario?.nome ?? "Voluntário(a)",
        diasUteisDecorridos,
      });

      alertsSent += 1;
      detalhes.push({
        id_candidatura: item.id_candidatura,
        ong_email: ong.email,
        dias_uteis_decorridos: diasUteisDecorridos,
        status_envio: dispatch.statusEnvio,
        fallback: dispatch.fallback,
      });
    }

    return jsonOk({
      checked: (pendentes ?? []).length,
      slaDiasUteis: SLA_DIAS_UTEIS,
      breached: vencidas.length,
      alertsSent,
      skippedAlreadyAlerted,
      detalhes,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

/**
 * GET /api/cron/sla-candidaturas (padrão do Vercel Cron)
 */
export async function GET(request: NextRequest) {
  return runSlaCheck(request);
}

/**
 * POST /api/cron/sla-candidaturas (suporte a acionamento manual/externo)
 */
export async function POST(request: NextRequest) {
  return runSlaCheck(request);
}
