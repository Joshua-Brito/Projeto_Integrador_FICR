import { type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireOng } from "@/lib/auth/rbac";
import {
  countApprovedCandidaturas,
  syncVagaFilledStatus,
} from "@/lib/business/vagas";
import { positiveIdParamSchema } from "@/lib/validations/common";
import { updateVagaSchema } from "@/lib/validations/vaga";
import {
  handleRouteError,
  HttpError,
  jsonOk,
  parseJsonBody,
} from "@/lib/http";
import type { Competencia, OngResumoPublico, Vaga } from "@/types";

interface RouteContext {
  params: Promise<{ id: string }>;
}

interface VagaRowWithRelations extends Vaga {
  vaga_competencia?: Array<{
    competencia: Competencia | null;
  }>;
}

/**
 * GET /api/vagas/[id]
 * Retorna detalhes completos de uma vaga (incluindo competências, resumo seguro
 * da ONG e total de vagas já preenchidas).
 */
export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const vagaId = positiveIdParamSchema.parse(id);

    const supabase = await createClient();
    const { data: vaga, error } = await supabase
      .from("vaga")
      .select(
        `
        *,
        vaga_competencia (
          competencia (
            id_competencia,
            nome,
            descricao
          )
        )
      `
      )
      .eq("id_vaga", vagaId)
      .maybeSingle<VagaRowWithRelations>();

    if (error) {
      throw error;
    }

    if (!vaga) {
      throw new HttpError(404, "Vaga não encontrada.");
    }

    const supabaseAdmin = createAdminClient();
    const [{ data: ong }, vagasPreenchidas] = await Promise.all([
      supabaseAdmin
        .from("ong")
        .select("id_ong, nome, descricao, endereco")
        .eq("id_ong", vaga.ong_id_ong)
        .maybeSingle<OngResumoPublico>(),
      countApprovedCandidaturas(supabaseAdmin, vaga.id_vaga),
    ]);

    const competencias = (vaga.vaga_competencia ?? [])
      .map((vc) => vc.competencia)
      .filter((c): c is Competencia => c !== null);

    return jsonOk({
      vaga: {
        id_vaga: vaga.id_vaga,
        titulo: vaga.titulo,
        descricao: vaga.descricao,
        quantidade_vagas: vaga.quantidade_vagas,
        carga_horaria: vaga.carga_horaria,
        horario: vaga.horario,
        data_publicacao: vaga.data_publicacao,
        data_encerramento: vaga.data_encerramento,
        status_vaga: vaga.status_vaga,
        ong_id_ong: vaga.ong_id_ong,
        ong: ong ?? null,
        competencias,
        vagas_preenchidas: vagasPreenchidas,
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

/**
 * PATCH /api/vagas/[id]
 * Atualiza os dados e competências de uma vaga pertencente à ONG autenticada.
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { ong, supabase } = await requireOng();
    const { id } = await context.params;
    const vagaId = positiveIdParamSchema.parse(id);

    const body = await parseJsonBody(request);
    const input = updateVagaSchema.parse(body);

    const { data: existing, error: findError } = await supabase
      .from("vaga")
      .select("*")
      .eq("id_vaga", vagaId)
      .eq("ong_id_ong", ong.id_ong)
      .maybeSingle<Vaga>();

    if (findError) {
      throw findError;
    }

    if (!existing) {
      throw new HttpError(
        404,
        "Vaga não encontrada ou sem permissão de edição."
      );
    }

    const nextPublicacao = input.data_publicacao ?? existing.data_publicacao;
    const nextEncerramento =
      input.data_encerramento ?? existing.data_encerramento;

    if (nextEncerramento < nextPublicacao) {
      throw new HttpError(
        400,
        "Data de encerramento deve ser igual ou posterior à data de publicação."
      );
    }

    const { competencia_ids, ...vagaFields } = input;

    if (
      Object.keys(vagaFields).length === 0 &&
      competencia_ids === undefined
    ) {
      throw new HttpError(400, "Informe ao menos um campo para atualizar.");
    }

    if (Object.keys(vagaFields).length > 0) {
      const { error: updateError } = await supabase
        .from("vaga")
        .update(vagaFields)
        .eq("id_vaga", vagaId)
        .eq("ong_id_ong", ong.id_ong);

      if (updateError) {
        throw updateError;
      }
    }

    if (competencia_ids !== undefined) {
      const { error: delError } = await supabase
        .from("vaga_competencia")
        .delete()
        .eq("vaga_id_vaga", vagaId);

      if (delError) {
        throw delError;
      }

      const uniqueIds = [...new Set(competencia_ids)];
      if (uniqueIds.length > 0) {
        const { error: insError } = await supabase
          .from("vaga_competencia")
          .insert(
            uniqueIds.map((competenciaId) => ({
              vaga_id_vaga: vagaId,
              competencia_id_competencia: competenciaId,
            }))
          );

        if (insError) {
          throw insError;
        }
      }
    }

    // Garante consistência da RN03 caso `quantidade_vagas` tenha sido reduzida
    const supabaseAdmin = createAdminClient();
    await syncVagaFilledStatus(supabaseAdmin, vagaId);

    const { data: updated, error: reloadError } = await supabase
      .from("vaga")
      .select(
        `
        *,
        vaga_competencia (
          competencia (
            id_competencia,
            nome,
            descricao
          )
        )
      `
      )
      .eq("id_vaga", vagaId)
      .single<VagaRowWithRelations>();

    if (reloadError) {
      throw reloadError;
    }

    const competencias = (updated.vaga_competencia ?? [])
      .map((vc) => vc.competencia)
      .filter((c): c is Competencia => c !== null);

    return jsonOk({
      message: "Vaga atualizada com sucesso.",
      vaga: {
        id_vaga: updated.id_vaga,
        titulo: updated.titulo,
        descricao: updated.descricao,
        quantidade_vagas: updated.quantidade_vagas,
        carga_horaria: updated.carga_horaria,
        horario: updated.horario,
        data_publicacao: updated.data_publicacao,
        data_encerramento: updated.data_encerramento,
        status_vaga: updated.status_vaga,
        ong_id_ong: updated.ong_id_ong,
        competencias,
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

/**
 * DELETE /api/vagas/[id]
 * Remove uma vaga pertencente à ONG autenticada.
 */
export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { ong, supabase } = await requireOng();
    const { id } = await context.params;
    const vagaId = positiveIdParamSchema.parse(id);

    const { data, error } = await supabase
      .from("vaga")
      .delete()
      .eq("id_vaga", vagaId)
      .eq("ong_id_ong", ong.id_ong)
      .select("id_vaga")
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      throw new HttpError(
        404,
        "Vaga não encontrada ou sem permissão para exclusão."
      );
    }

    return jsonOk({
      message: "Vaga removida com sucesso.",
      id_vaga: data.id_vaga,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
