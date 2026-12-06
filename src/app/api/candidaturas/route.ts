import { type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAuth, requireVoluntario } from "@/lib/auth/rbac";
import { countBusinessDays, isSlaBreached } from "@/lib/business/sla";
import {
  countApprovedCandidaturas,
  shouldLockVagaAsFilled,
  syncVagaFilledStatus,
} from "@/lib/business/vagas";
import { notifyCandidaturaRecebida } from "@/lib/notifications/service";
import { createCandidaturaSchema } from "@/lib/validations/candidatura";
import { positiveIdParamSchema } from "@/lib/validations/common";
import {
  handleRouteError,
  HttpError,
  jsonOk,
  parseJsonBody,
} from "@/lib/http";
import type {
  Notificacao,
  OngResumoPublico,
  StatusCandidatura,
  StatusRegistro,
  Vaga,
} from "@/types";

interface CandidaturaRow {
  id_candidatura: number;
  data_inscricao: string;
  data_ultima_atualizacao: string;
  observacao: string | null;
  voluntario_id_voluntario: number;
  vaga_id_vaga: number;
  status_id_status: number;
  status: StatusRegistro | null;
  vaga: Pick<
    Vaga,
    | "id_vaga"
    | "titulo"
    | "horario"
    | "carga_horaria"
    | "status_vaga"
    | "quantidade_vagas"
    | "ong_id_ong"
  > | null;
  voluntario?: {
    id_voluntario: number;
    nome: string;
    email: string;
    telefone: string | null;
    data_nascimento: string;
  } | null;
  notificacao?: Notificacao[];
}

/**
 * GET /api/candidaturas
 * - Voluntário: lista suas próprias candidaturas com status, vaga, ONG e histórico de notificações.
 * - ONG: lista as candidaturas recebidas nas SUAS vagas (com filtros `?vaga_id=` e `?status=`)
 *   e indicador de SLA de 7 dias úteis (RN02) para o painel de triagem (RF02).
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth();
    const searchParams = request.nextUrl.searchParams;
    const vagaIdParam = searchParams.get("vaga_id")?.trim();
    const statusFilter = searchParams.get("status")?.trim();

    let query = auth.supabase
      .from("candidatura")
      .select(
        `
        id_candidatura,
        data_inscricao,
        data_ultima_atualizacao,
        observacao,
        voluntario_id_voluntario,
        vaga_id_vaga,
        status_id_status,
        status (
          id_status,
          descricao
        ),
        vaga (
          id_vaga,
          titulo,
          horario,
          carga_horaria,
          status_vaga,
          quantidade_vagas,
          ong_id_ong
        ),
        voluntario (
          id_voluntario,
          nome,
          email,
          telefone,
          data_nascimento
        ),
        notificacao (
          id_notificacao,
          mensagem,
          data_envio,
          tipo,
          status_envio,
          candidatura_id_candidatura
        )
      `
      )
      .order("data_inscricao", { ascending: false });

    if (auth.role === "voluntario" && auth.voluntario) {
      query = query.eq("voluntario_id_voluntario", auth.voluntario.id_voluntario);
    }

    if (vagaIdParam) {
      const vagaId = positiveIdParamSchema.parse(vagaIdParam);
      query = query.eq("vaga_id_vaga", vagaId);
    }

    const { data, error } = await query.returns<CandidaturaRow[]>();
    if (error) {
      throw error;
    }

    let rows = data ?? [];

    // Filtro por nome do status (ex.: ?status=Em análise)
    if (statusFilter) {
      rows = rows.filter((row) => row.status?.descricao === statusFilter);
    }

    // Enriquece com resumo público seguro da ONG para cada vaga
    const ongIds = [
      ...new Set(
        rows
          .map((row) => row.vaga?.ong_id_ong)
          .filter((id): id is number => typeof id === "number")
      ),
    ];

    const ongMap = new Map<number, OngResumoPublico>();
    if (ongIds.length > 0) {
      const supabaseAdmin = createAdminClient();
      const { data: ongs } = await supabaseAdmin
        .from("ong")
        .select("id_ong, nome, descricao, endereco")
        .in("id_ong", ongIds)
        .returns<OngResumoPublico[]>();

      for (const ong of ongs ?? []) {
        ongMap.set(ong.id_ong, ong);
      }
    }

    const now = new Date();
    const candidaturas = rows.map((row) => {
      const statusDescricao = row.status?.descricao as
        | StatusCandidatura
        | undefined;
      const emAnalise = statusDescricao === "Em análise";
      const diasUteisAguardando = emAnalise
        ? countBusinessDays(new Date(row.data_inscricao), now)
        : 0;

      return {
        id_candidatura: row.id_candidatura,
        data_inscricao: row.data_inscricao,
        data_ultima_atualizacao: row.data_ultima_atualizacao,
        observacao: row.observacao,
        status: row.status,
        vaga: row.vaga
          ? {
              ...row.vaga,
              ong: ongMap.get(row.vaga.ong_id_ong) ?? null,
            }
          : null,
        voluntario: auth.role === "ong" ? row.voluntario ?? null : undefined,
        dias_uteis_aguardando: diasUteisAguardando,
        sla_vencido: emAnalise ? isSlaBreached(row.data_inscricao, now) : false,
        notificacoes: row.notificacao ?? [],
      };
    });

    return jsonOk({ candidaturas, total: candidaturas.length });
  } catch (error) {
    return handleRouteError(error);
  }
}

/**
 * POST /api/candidaturas
 * Realiza a inscrição de um voluntário em uma vaga aberta.
 * - RN03: bloqueia inscrição caso a vaga esteja "Preenchida" ou "Encerrada".
 * - RN01: dispara confirmação imediata ao voluntário (Resend + fallback + tabela notificacao).
 */
export async function POST(request: NextRequest) {
  try {
    const { voluntario, supabase } = await requireVoluntario();
    const body = await parseJsonBody(request);
    const input = createCandidaturaSchema.parse(body);

    const supabaseAdmin = createAdminClient();

    // Consulta a vaga com cliente admin para dar erro semântico claro se estiver Preenchida/Encerrada
    const { data: vaga, error: vagaError } = await supabaseAdmin
      .from("vaga")
      .select(
        `
        id_vaga,
        titulo,
        quantidade_vagas,
        status_vaga,
        ong_id_ong,
        ong (
          nome
        )
      `
      )
      .eq("id_vaga", input.vaga_id_vaga)
      .maybeSingle<{
        id_vaga: number;
        titulo: string;
        quantidade_vagas: number;
        status_vaga: Vaga["status_vaga"];
        ong_id_ong: number;
        ong: { nome: string } | null;
      }>();

    if (vagaError) {
      throw vagaError;
    }

    if (!vaga) {
      throw new HttpError(404, "Vaga não encontrada.");
    }

    // RN03: impede inscrição em vaga já preenchida ou encerrada
    if (vaga.status_vaga !== "Aberta") {
      throw new HttpError(
        409,
        `Esta vaga está marcada como "${vaga.status_vaga}" e não aceita novas candidaturas.`
      );
    }

    const approvedCount = await countApprovedCandidaturas(
      supabaseAdmin,
      vaga.id_vaga
    );
    if (shouldLockVagaAsFilled(approvedCount, vaga.quantidade_vagas)) {
      await syncVagaFilledStatus(supabaseAdmin, vaga.id_vaga);
      throw new HttpError(
        409,
        "Esta vaga atingiu o limite de voluntários aprovados e foi marcada como Preenchida."
      );
    }

    const { data: statusInicial, error: statusError } = await supabaseAdmin
      .from("status")
      .select("id_status, descricao")
      .eq("descricao", "Em análise")
      .single<StatusRegistro>();

    if (statusError || !statusInicial) {
      throw new HttpError(
        500,
        "Status inicial 'Em análise' não configurado no banco de dados."
      );
    }

    const { data: candidatura, error: insertError } = await supabase
      .from("candidatura")
      .insert({
        voluntario_id_voluntario: voluntario.id_voluntario,
        vaga_id_vaga: vaga.id_vaga,
        status_id_status: statusInicial.id_status,
        observacao: input.observacao ?? null,
      })
      .select("*")
      .single();

    if (insertError) {
      if (insertError.code === "23505") {
        throw new HttpError(
          409,
          "Você já possui uma candidatura registrada para esta vaga."
        );
      }
      throw insertError;
    }

    // RN01: confirmação imediata ao voluntário + registro auditável na tabela notificacao
    const notificacao = await notifyCandidaturaRecebida({
      supabaseAdmin,
      candidaturaId: candidatura.id_candidatura,
      voluntarioNome: voluntario.nome,
      voluntarioEmail: voluntario.email,
      vagaTitulo: vaga.titulo,
      ongNome: vaga.ong?.nome ?? "ONG parceira",
    });

    return jsonOk(
      {
        message:
          "Candidatura enviada com sucesso! Enviamos uma confirmação para o seu e-mail.",
        candidatura: {
          ...candidatura,
          status: statusInicial,
        },
        notificacao,
      },
      201
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
