import { createClient } from "@supabase/supabase-js";

/**
 * Cliente Supabase administrativo com `SUPABASE_SERVICE_ROLE_KEY`.
 *
 * REGRAS DE SEGURANÇA:
 * - Uso EXCLUSIVO no servidor (Route Handlers, serviços de notificação e Cron Jobs).
 * - NUNCA importe este arquivo em Client Components ("use client").
 * - Este cliente ignora políticas RLS; portanto, toda validação de permissão (RBAC)
 *   deve ser feita antes de utilizá-lo.
 */
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Variáveis NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórias no servidor."
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
