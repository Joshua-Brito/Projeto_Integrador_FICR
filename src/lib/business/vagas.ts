import type { SupabaseClient } from "@supabase/supabase-js";
import type { StatusVaga } from "@/types";

/**
 * Regra de Negócio RN03 — Bloqueio automático de vaga preenchida.
 *
 * Quando o total de voluntários aprovados atingir `quantidade_vagas`,
 * a vaga deve ser marcada automaticamente como "Preenchida" e bloqueada
 * para novas candidaturas.
 */
export function shouldLockVagaAsFilled(
  approvedCount: number,
  quantidadeVagas: number
): boolean {
  return quantidadeVagas > 0 && approvedCount >= quantidadeVagas;
}

export interface SyncVagaFillResult {
  vagaId: number;
  approvedCount: number;
  quantidadeVagas: number;
  statusAnterior: StatusVaga;
  statusAtual: StatusVaga;
  foiBloqueadaAutomaticamente: boolean;
}

/**
 * Conta quantas candidaturas estão com status "Aprovada" para a vaga informada.
 */
export async function countApprovedCandidaturas(
  supabase: SupabaseClient,
  vagaId: number
): Promise<number> {
  const { data: statusAprovada, error: statusError } = await supabase
    .from("status")
    .select("id_status")
    .eq("descricao", "Aprovada")
    .single();

  if (statusError || !statusAprovada) {
    throw new Error("Status padrão 'Aprovada' não encontrado na tabela status.");
  }

  const { count, error } = await supabase
    .from("candidatura")
    .select("id_candidatura", { count: "exact", head: true })
    .eq("vaga_id_vaga", vagaId)
    .eq("status_id_status", statusAprovada.id_status);

  if (error) {
    throw error;
  }

  return count ?? 0;
}

/**
 * Sincroniza o status da vaga de acordo com a RN03 após uma aprovação.
 * Se o limite de `quantidade_vagas` for atingido e a vaga ainda estiver "Aberta",
 * atualiza automaticamente `status_vaga` para "Preenchida".
 */
export async function syncVagaFilledStatus(
  supabase: SupabaseClient,
  vagaId: number
): Promise<SyncVagaFillResult> {
  const { data: vaga, error: vagaError } = await supabase
    .from("vaga")
    .select("id_vaga, quantidade_vagas, status_vaga")
    .eq("id_vaga", vagaId)
    .single<{
      id_vaga: number;
      quantidade_vagas: number;
      status_vaga: StatusVaga;
    }>();

  if (vagaError || !vaga) {
    throw new Error(`Vaga #${vagaId} não encontrada ao validar RN03.`);
  }

  const approvedCount = await countApprovedCandidaturas(supabase, vagaId);
  const deveBloquear =
    vaga.status_vaga === "Aberta" &&
    shouldLockVagaAsFilled(approvedCount, vaga.quantidade_vagas);

  if (deveBloquear) {
    const { error: updateError } = await supabase
      .from("vaga")
      .update({ status_vaga: "Preenchida" })
      .eq("id_vaga", vagaId);

    if (updateError) {
      throw updateError;
    }

    return {
      vagaId,
      approvedCount,
      quantidadeVagas: vaga.quantidade_vagas,
      statusAnterior: vaga.status_vaga,
      statusAtual: "Preenchida",
      foiBloqueadaAutomaticamente: true,
    };
  }

  return {
    vagaId,
    approvedCount,
    quantidadeVagas: vaga.quantidade_vagas,
    statusAnterior: vaga.status_vaga,
    statusAtual: vaga.status_vaga,
    foiBloqueadaAutomaticamente: false,
  };
}
