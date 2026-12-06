import { type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireOng, requireVoluntario } from "@/lib/auth/rbac";
import {
  countApprovedCandidaturas,
  shouldLockVagaAsFilled,
  syncVagaFilledStatus,
} from "@/lib/business/vagas";
import { notifyMudancaStatusCandidatura } from "@/lib/notifications/service";
import { updateCandidaturaStatusSchema } from "@/lib/validations/candidatura";
import { positiveIdParamSchema } from "@/lib/validations/common";
import {
  handleRouteError,
  HttpError,
  jsonOk,
  parseJsonBody,
} from "@/lib/http";
import type { StatusRegistro, Vaga } from "@/types";

interface RouteContext {
  params: Promise<{ id: string }>;
}

interface CandidaturaTriagemRow {
  id_candidatura: number;
  observacao: string | null;
  vaga_id_vaga: number;
  status_id_status: number;
  status: StatusRegistro | null;
  vaga: Pick<
    Vaga,
    "id_vaga" | "titulo" | "quantidade_vagas" | "status_vaga" | "ong_id_ong"
  > | null;
  voluntario: {
    id_voluntario: number;
    nome: string;
    email: string;
  } | null;
}

/**
 * PATCH /api/candidaturas/[id]
 * Triagem de candidatura pela ONG dona da vaga (RF02):
 * - Altera o status (Aprovada, Rejeitada, Fila de espera, Em análise) + observação;
 * - RN03: impede aprovar acima de `quantidade_vagas` e bloqueia a vaga
 *   automaticamente como "Preenchida" ao atingir o limite;
 * - RF03: notifica automaticamente o voluntário sobre a mudança de status.
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { ong, supabase } = await requireOng();
    const { id } = await context.params;
    const candidaturaId = positiveIdParamSchema.parse(id);

    const body = await parseJsonBody(request);
    const input = updateCandidaturaStatusSchema.parse(body);

    const { data: candidatura, error: findError } = await supabase
      .from("candidatura")
      .select(
        `
        id_candidatura,
        observacao,
        vaga_id_vaga,
        status_id_status,
        status (
          id_status,
          descricao
        ),
        vaga (
          id_vaga,
          titulo,
          quantidade_vagas,
          status_vaga,
          ong_id_ong
        ),
        voluntario (
          id_voluntario,
          nome,
          email
        )
      `
      )
      .eq("id_candidatura", candidaturaId)
      .maybeSingle<CandidaturaTriagemRow>();

    if (findError) {
      throw findError;
    }

    if (!candidatura || !candidatura.vaga || candidatura.vaga.ong_id_ong !== ong.id_ong) {
      throw new HttpError(
        404,
        "Candidatura não encontrada ou não pertence a uma vaga desta ONG."
      );
    }

    const supabaseAdmin = createAdminClient();
    const { data: novoStatus, error: statusError } = await supabaseAdmin
      .from("status")
      .select("id_status, descricao")
      .eq("descricao", input.status)
      .single<StatusRegistro>();

    if (statusError || !novoStatus) {
      throw new HttpError(400, `Status "${input.status}" não encontrado.`);
    }

    const jaEstavaAprovada = candidatura.status?.descricao === "Aprovada";

    // RN03 (pré-validação): bloqueia aprovação se o limite da vaga já foi alcançado
    if (input.status === "Aprovada" && !jaEstavaAprovada) {
      const aprovadosAtuais = await countApprovedCandidaturas(
        supabaseAdmin,
        candidatura.vaga.id_vaga
      );

      if (
        shouldLockVagaAsFilled(
          aprovadosAtuais,
          candidatura.vaga.quantidade_vagas
        )
      ) {
        await syncVagaFilledStatus(supabaseAdmin, candidatura.vaga.id_vaga);
        throw new HttpError(
          409,
          "Esta vaga já atingiu o limite máximo de voluntários aprovados (RN03)."
        );
      }
    }

    const updatePayload: {
      status_id_status: number;
      observacao?: string | null;
    } = {
      status_id_status: novoStatus.id_status,
    };

    if (input.observacao !== undefined) {
      updatePayload.observacao = input.observacao;
    }

    const { data: updated, error: updateError } = await supabase
      .from("candidatura")
      .update(updatePayload)
      .eq("id_candidatura", candidaturaId)
      .select("*")
      .single();

    if (updateError) {
      throw updateError;
    }

    // RN03 (pós-aprovação): marca vaga como "Preenchida" ao atingir quantidade_vagas
    const vagaSync = await syncVagaFilledStatus(
      supabaseAdmin,
      candidatura.vaga.id_vaga
    );

    // RF03: notifica o voluntário automaticamente sobre a mudança de status
    const notificacao = candidatura.voluntario
      ? await notifyMudancaStatusCandidatura({
          supabaseAdmin,
          candidaturaId,
          voluntarioNome: candidatura.voluntario.nome,
          voluntarioEmail: candidatura.voluntario.email,
          vagaTitulo: candidatura.vaga.titulo,
          ongNome: ong.nome,
          novoStatus: input.status,
          observacao: input.observacao ?? updated.observacao,
        })
      : null;

    return jsonOk({
      message: vagaSync.foiBloqueadaAutomaticamente
        ? "Status atualizado e vaga bloqueada automaticamente como Preenchida (RN03)."
        : "Status da candidatura atualizado com sucesso.",
      candidatura: {
        ...updated,
        status: novoStatus,
      },
      vagaStatus: vagaSync,
      notificacao,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

/**
 * DELETE /api/candidaturas/[id]
 * Permite ao voluntário cancelar (remover) sua própria candidatura.
 */
export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { voluntario, supabase } = await requireVoluntario();
    const { id } = await context.params;
    const candidaturaId = positiveIdParamSchema.parse(id);

    const { data, error } = await supabase
      .from("candidatura")
      .delete()
      .eq("id_candidatura", candidaturaId)
      .eq("voluntario_id_voluntario", voluntario.id_voluntario)
      .select("id_candidatura")
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      throw new HttpError(
        404,
        "Candidatura não encontrada ou sem permissão para cancelamento."
      );
    }

    return jsonOk({
      message: "Candidatura cancelada com sucesso.",
      id_candidatura: data.id_candidatura,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
