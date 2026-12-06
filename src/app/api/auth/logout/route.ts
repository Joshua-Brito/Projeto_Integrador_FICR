import { createClient } from "@/lib/supabase/server";
import { handleRouteError, jsonOk } from "@/lib/http";

/**
 * POST /api/auth/logout
 * Encerra a sessão atual no Supabase Auth e limpa os cookies SSR.
 */
export async function POST() {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw error;
    }

    return jsonOk({ message: "Sessão encerrada com sucesso." });
  } catch (error) {
    return handleRouteError(error);
  }
}
