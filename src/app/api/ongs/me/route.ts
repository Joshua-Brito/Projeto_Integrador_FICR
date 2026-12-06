import { type NextRequest } from "next/server";
import { requireOng } from "@/lib/auth/rbac";
import { updateOngSchema } from "@/lib/validations/perfil";
import {
  handleRouteError,
  HttpError,
  jsonOk,
  parseJsonBody,
} from "@/lib/http";

/**
 * GET /api/ongs/me
 * Retorna o perfil completo da ONG autenticada (RBAC: somente ONG).
 */
export async function GET() {
  try {
    const { ong } = await requireOng();
    return jsonOk({ ong });
  } catch (error) {
    return handleRouteError(error);
  }
}

/**
 * PATCH /api/ongs/me
 * Atualiza os dados editáveis da ONG autenticada (CNPJ e registro LGPD são imutáveis).
 */
export async function PATCH(request: NextRequest) {
  try {
    const { ong, supabase } = await requireOng();
    const body = await parseJsonBody(request);
    const input = updateOngSchema.parse(body);

    if (Object.keys(input).length === 0) {
      throw new HttpError(400, "Informe ao menos um campo para atualizar.");
    }

    const { data, error } = await supabase
      .from("ong")
      .update(input)
      .eq("id_ong", ong.id_ong)
      .select("*")
      .single();

    if (error) {
      throw error;
    }

    return jsonOk({
      message: "Perfil da ONG atualizado com sucesso.",
      ong: data,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
