import { createBrowserClient } from "@supabase/ssr";

/**
 * Cria um cliente Supabase para uso em Client Components ("use client").
 * Utiliza apenas variáveis públicas (NEXT_PUBLIC_*); a segurança dos dados
 * é garantida pelas políticas de Row Level Security (RLS) no PostgreSQL.
 */
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Variáveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY não configuradas. Copie .env.example para .env.local."
    );
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
