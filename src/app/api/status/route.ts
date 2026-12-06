import { createClient } from "@/lib/supabase/server";
import { handleRouteError, jsonOk } from "@/lib/http";

/**
 * GET /api/status
 * Lista os status padronizados das candidaturas (Em análise, Aprovada, Rejeitada, Fila de espera).
 */
export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("status")
      .select("id_status, descricao")
      .order("id_status", { ascending: true });

    if (error) {
      throw error;
    }

    return jsonOk({ status: data ?? [] });
  } catch (error) {
    return handleRouteError(error);
  }
}
