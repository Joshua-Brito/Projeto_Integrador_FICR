import { requireAuth } from "@/lib/auth/rbac";
import { handleRouteError, jsonOk } from "@/lib/http";

/**
 * GET /api/auth/me
 * Retorna o usuário autenticado, seu papel (`ong` ou `voluntario`) e seus dados cadastrais.
 */
export async function GET() {
  try {
    const context = await requireAuth();

    return jsonOk({
      role: context.role,
      user: {
        id: context.user.id,
        email: context.user.email,
      },
      perfil: context.role === "ong" ? context.ong : context.voluntario,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
