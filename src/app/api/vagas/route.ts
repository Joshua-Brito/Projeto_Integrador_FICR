import { type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedContext, requireOng } from "@/lib/auth/rbac";
import { createVagaSchema } from "@/lib/validations/vaga";
import { positiveIdParamSchema, todayIsoDate } from "@/lib/validations/common";
import {
  handleRouteError,
  HttpError,
  jsonOk,
  parseJsonBody,
} from "@/lib/http";
import type { Competencia, OngResumoPublico, Vaga } from "@/types";

interface VagaRowWithRelations extends Vaga {
  vaga_competencia?: Array<{
    competencia: Competencia | null;
  }>;
}

/**
 * Busca resumos públicos seguros das ONGs (sem CNPJ, IP LGPD ou e-mail)
 * e a contagem de candidaturas aprovadas por vaga.
 */
async function enrichVagas(rows: VagaRowWithRelations[]) {
  if (rows.length === 0) {
    return [];
  }

  const supabaseAdmin = createAdminClient();
  const ongIds = [...new Set(rows.map((r) => r.ong_id_ong))];
  const vagaIds = rows.map((r) => r.id_vaga);

  const [{ data: ongs }, { data: statusAprovada }] = await Promise.all([
    supabaseAdmin
      .from("ong")
      .select("id_ong, nome, descricao, endereco")
      .in("id_ong", ongIds)
      .returns<OngResumoPublico[]>(),
    supabaseAdmin
      .from("status")
      .select("id_status")
      .eq("descricao", "Aprovada")
      .maybeSingle(),
  ]);

  const approvedByVaga = new Map<number, number>();
  if (statusAprovada) {
    const { data: aprovadas } = await supabaseAdmin
      .from("candidatura")
      .select("vaga_id_vaga")
      .in("vaga_id_vaga", vagaIds)
      .eq("status_id_status", statusAprovada.id_status);

    for (const item of aprovadas ?? []) {
      approvedByVaga.set(
        item.vaga_id_vaga,
        (approvedByVaga.get(item.vaga_id_vaga) ?? 0) + 1
      );
    }
  }

  const ongMap = new Map((ongs ?? []).map((ong) => [ong.id_ong, ong]));

  return rows.map((row) => {
    const competencias = (row.vaga_competencia ?? [])
      .map((vc) => vc.competencia)
      .filter((c): c is Competencia => c !== null);

    return {
      id_vaga: row.id_vaga,
      titulo: row.titulo,
      descricao: row.descricao,
      quantidade_vagas: row.quantidade_vagas,
      carga_horaria: row.carga_horaria,
      horario: row.horario,
      data_publicacao: row.data_publicacao,
      data_encerramento: row.data_encerramento,
      status_vaga: row.status_vaga,
      ong_id_ong: row.ong_id_ong,
      ong: ongMap.get(row.ong_id_ong) ?? null,
      competencias,
      vagas_preenchidas: approvedByVaga.get(row.id_vaga) ?? 0,
    };
  });
}

/**
 * GET /api/vagas
 * Lista vagas abertas do catálogo público (ou todas as vagas da ONG se `?minhas=true`).
 * Filtros opcionais: `q`, `competencia_id`, `status` (apenas com `minhas=true`).
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const minhas = searchParams.get("minhas") === "true";
    const queryText = searchParams.get("q")?.trim();
    const statusFilter = searchParams.get("status")?.trim();
    const competenciaIdParam = searchParams.get("competencia_id")?.trim();

    let competenciaId: number | null = null;
    if (competenciaIdParam) {
      competenciaId = positiveIdParamSchema.parse(competenciaIdParam);
    }

    const supabase = await createClient();
    let query = supabase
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
      .order("data_publicacao", { ascending: false })
      .order("id_vaga", { ascending: false });

    if (minhas) {
      const auth = await getAuthenticatedContext();
      if (!auth || auth.role !== "ong" || !auth.ong) {
        throw new HttpError(
          403,
          "O parâmetro minhas=true é restrito a ONGs autenticadas."
        );
      }

      query = query.eq("ong_id_ong", auth.ong.id_ong);
      if (
        statusFilter &&
        ["Aberta", "Preenchida", "Encerrada"].includes(statusFilter)
      ) {
        query = query.eq("status_vaga", statusFilter);
      }
    } else {
      // Catálogo público exibe apenas vagas abertas para novas inscrições
      query = query.eq("status_vaga", "Aberta");
    }

    if (queryText) {
      // Escapa curingas e vírgulas do filtro PostgREST
      const safeTerm = queryText.replaceAll(",", " ").replaceAll("%", "");
      query = query.or(
        `titulo.ilike.%${safeTerm}%,descricao.ilike.%${safeTerm}%`
      );
    }

    const { data, error } = await query.returns<VagaRowWithRelations[]>();
    if (error) {
      throw error;
    }

    let vagas = await enrichVagas(data ?? []);

    if (competenciaId !== null) {
      vagas = vagas.filter((vaga) =>
        vaga.competencias.some((c) => c.id_competencia === competenciaId)
      );
    }

    return jsonOk({ vagas, total: vagas.length });
  } catch (error) {
    return handleRouteError(error);
  }
}

/**
 * POST /api/vagas
 * Publica uma nova vaga parametrizada com competências (RF01 — somente ONG).
 */
export async function POST(request: NextRequest) {
  try {
    const { ong, supabase } = await requireOng();
    const body = await parseJsonBody(request);
    const input = createVagaSchema.parse(body);

    const { data: vaga, error: insertError } = await supabase
      .from("vaga")
      .insert({
        titulo: input.titulo,
        descricao: input.descricao,
        quantidade_vagas: input.quantidade_vagas,
        carga_horaria: input.carga_horaria,
        horario: input.horario,
        data_publicacao: input.data_publicacao ?? todayIsoDate(),
        data_encerramento: input.data_encerramento,
        status_vaga: "Aberta",
        ong_id_ong: ong.id_ong,
      })
      .select("*")
      .single<Vaga>();

    if (insertError) {
      throw insertError;
    }

    const uniqueCompetenciaIds = [...new Set(input.competencia_ids)];
    if (uniqueCompetenciaIds.length > 0) {
      const { error: relError } = await supabase
        .from("vaga_competencia")
        .insert(
          uniqueCompetenciaIds.map((competenciaId) => ({
            vaga_id_vaga: vaga.id_vaga,
            competencia_id_competencia: competenciaId,
          }))
        );

      if (relError) {
        // Desfaz a criação da vaga caso algum ID de competência seja inválido
        await supabase.from("vaga").delete().eq("id_vaga", vaga.id_vaga);
        throw relError;
      }
    }

    const { data: vagaCompleta } = await supabase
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
      .eq("id_vaga", vaga.id_vaga)
      .single<VagaRowWithRelations>();

    const [vagaEnriquecida] = await enrichVagas(
      vagaCompleta ? [vagaCompleta] : [vaga]
    );

    return jsonOk(
      {
        message: "Vaga publicada com sucesso.",
        vaga: vagaEnriquecida,
      },
      201
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
