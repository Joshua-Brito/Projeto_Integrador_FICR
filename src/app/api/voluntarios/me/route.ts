import { type NextRequest } from "next/server";
import { requireVoluntario } from "@/lib/auth/rbac";
import { updateVoluntarioSchema } from "@/lib/validations/perfil";
import {
  handleRouteError,
  HttpError,
  jsonOk,
  parseJsonBody,
} from "@/lib/http";

/**
 * GET /api/voluntarios/me
 * Retorna o perfil completo do voluntário autenticado (RBAC: somente Voluntário).
 */
export async function GET() {
  try {
    const { voluntario } = await requireVoluntario();
    return jsonOk({ voluntario });
  } catch (error) {
    return handleRouteError(error);
  }
}

/**
 * PATCH /api/voluntarios/me
 * Atualiza os dados editáveis do voluntário autenticado (CPF e registro LGPD são imutáveis).
 */
export async function PATCH(request: NextRequest) {
  try {
    const { voluntario, supabase } = await requireVoluntario();
    const body = await parseJsonBody(request);
    const input = updateVoluntarioSchema.parse(body);

    if (Object.keys(input).length === 0) {
      throw new HttpError(400, "Informe ao menos um campo para atualizar.");
    }

    const { data, error } = await supabase
      .from("voluntario")
      .update(input)
      .eq("id_voluntario", voluntario.id_voluntario)
      .select("*")
      .single();

    if (error) {
      throw error;
    }

    return jsonOk({
      message: "Perfil do voluntário atualizado com sucesso.",
      voluntario: data,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
