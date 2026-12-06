import { createClient } from "@/lib/supabase/server";
import { handleRouteError, jsonOk } from "@/lib/http";

/**
 * GET /api/competencias
 * Lista o catálogo público de competências para formulários e filtros de vagas.
 */
export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("competencia")
      .select("id_competencia, nome, descricao")
      .order("nome", { ascending: true });

    if (error) {
      throw error;
    }

    return jsonOk({ competencias: data ?? [] });
  } catch (error) {
    return handleRouteError(error);
  }
}
