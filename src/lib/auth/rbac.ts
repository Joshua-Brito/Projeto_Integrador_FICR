import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { HttpError } from "@/lib/http";
import type { Ong, UserRole, Voluntario } from "@/types";

export interface AuthenticatedContext {
  user: User;
  role: UserRole;
  ong: Ong | null;
  voluntario: Voluntario | null;
  supabase: Awaited<ReturnType<typeof createClient>>;
}

/**
 * Resolve o usuário autenticado via Supabase Auth e identifica seu perfil
 * real no banco (`ong` ou `voluntario`) para garantir RBAC estrito (RNF03).
 */
export async function getAuthenticatedContext(): Promise<AuthenticatedContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const [{ data: ong }, { data: voluntario }] = await Promise.all([
    supabase
      .from("ong")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle<Ong>(),
    supabase
      .from("voluntario")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle<Voluntario>(),
  ]);

  if (ong) {
    return { user, role: "ong", ong, voluntario: null, supabase };
  }

  if (voluntario) {
    return { user, role: "voluntario", ong: null, voluntario, supabase };
  }

  return null;
}

/**
 * Exige que a requisição pertença a um usuário autenticado com perfil válido.
 */
export async function requireAuth(): Promise<AuthenticatedContext> {
  const context = await getAuthenticatedContext();

  if (!context) {
    throw new HttpError(401, "Autenticação obrigatória para acessar este recurso.");
  }

  return context;
}

/**
 * Exige perfil de ONG (bloqueia Voluntários com HTTP 403).
 */
export async function requireOng(): Promise<
  AuthenticatedContext & { role: "ong"; ong: Ong }
> {
  const context = await requireAuth();

  if (context.role !== "ong" || !context.ong) {
    throw new HttpError(
      403,
      "Acesso restrito a instituições (ONGs) autenticadas."
    );
  }

  return {
    ...context,
    role: "ong",
    ong: context.ong,
  };
}

/**
 * Exige perfil de Voluntário (bloqueia ONGs com HTTP 403).
 */
export async function requireVoluntario(): Promise<
  AuthenticatedContext & { role: "voluntario"; voluntario: Voluntario }
> {
  const context = await requireAuth();

  if (context.role !== "voluntario" || !context.voluntario) {
    throw new HttpError(
      403,
      "Acesso restrito a voluntários autenticados."
    );
  }

  return {
    ...context,
    role: "voluntario",
    voluntario: context.voluntario,
  };
}
