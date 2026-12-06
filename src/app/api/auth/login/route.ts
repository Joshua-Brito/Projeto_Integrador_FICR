import { type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validations/auth";
import {
  handleRouteError,
  HttpError,
  jsonOk,
  parseJsonBody,
} from "@/lib/http";
import type { Ong, Voluntario } from "@/types";

/**
 * POST /api/auth/login
 * Autentica o usuário via Supabase Auth (gravando cookies HTTP-only SSR)
 * e retorna seu perfil identificado (ONG ou Voluntário).
 */
export async function POST(request: NextRequest) {
  try {
    const body = await parseJsonBody(request);
    const input = loginSchema.parse(body);

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });

    if (error || !data.user) {
      throw new HttpError(401, "E-mail ou senha inválidos.");
    }

    const [{ data: ong }, { data: voluntario }] = await Promise.all([
      supabase
        .from("ong")
        .select("*")
        .eq("user_id", data.user.id)
        .maybeSingle<Ong>(),
      supabase
        .from("voluntario")
        .select("*")
        .eq("user_id", data.user.id)
        .maybeSingle<Voluntario>(),
    ]);

    if (!ong && !voluntario) {
      throw new HttpError(
        403,
        "Conta autenticada sem perfil vinculado (ONG ou Voluntário)."
      );
    }

    const role = ong ? "ong" : "voluntario";

    return jsonOk({
      message: "Login realizado com sucesso.",
      role,
      user: {
        id: data.user.id,
        email: data.user.email,
      },
      perfil: ong ?? voluntario,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
