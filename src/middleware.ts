import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * Middleware global do Next.js.
 * Responsável por manter a sessão do Supabase Auth atualizada.
 * Regras de bloqueio de rotas por perfil (RBAC) serão acopladas na Etapa 3.
 */
export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Executa em todas as rotas, exceto arquivos estáticos internos do Next.js
     * e assets públicos comuns (imagens, ícones, manifest).
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
