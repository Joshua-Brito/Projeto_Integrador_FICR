import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const ONG_ONLY_PREFIXES = ["/ong"];
const VOLUNTARIO_ONLY_PREFIXES = ["/voluntario", "/minhas-candidaturas"];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Atualiza a sessão do usuário autenticado no Supabase Auth a cada requisição
 * e aplica bloqueio de rotas de interface por perfil (RBAC — RNF03).
 *
 * Observação: rotas `/api/*` validam autenticação e perfil diretamente via
 * `requireAuth()` / `requireOng()` / `requireVoluntario()` retornando JSON 401/403.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Permite rodar a aplicação localmente mesmo antes de preencher .env.local
  if (!supabaseUrl || !supabaseAnonKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        supabaseResponse = NextResponse.next({
          request,
        });

        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  // IMPORTANTE: garante a renovação do token de sessão via cookies.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Rotas de API respondem com JSON 401/403 nos próprios Route Handlers
  if (pathname.startsWith("/api/")) {
    return supabaseResponse;
  }

  const requiresOng = matchesPrefix(pathname, ONG_ONLY_PREFIXES);
  const requiresVoluntario = matchesPrefix(pathname, VOLUNTARIO_ONLY_PREFIXES);

  if (!requiresOng && !requiresVoluntario) {
    return supabaseResponse;
  }

  if (!user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Confere o perfil real do usuário nas tabelas protegidas por RLS
  if (requiresOng) {
    const { data: ong } = await supabase
      .from("ong")
      .select("id_ong")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!ong) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/vagas";
      return NextResponse.redirect(redirectUrl);
    }
  }

  if (requiresVoluntario) {
    const { data: voluntario } = await supabase
      .from("voluntario")
      .select("id_voluntario")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!voluntario) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/ong";
      return NextResponse.redirect(redirectUrl);
    }
  }

  return supabaseResponse;
}
