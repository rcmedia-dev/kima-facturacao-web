export type SupabaseAuthSource = 'hub' | 'faturas';

/**
 * Projeto Supabase único e dedicado (standalone). Os valores 'hub'/'faturas'
 * mantêm-se apenas como compatibilidade com o código existente (cookies,
 * coluna auth_source), mas resolvem ambos para a mesma configuração.
 */
export function getSupabaseAuthConfig(_source: SupabaseAuthSource = 'faturas'): {
  url: string;
  anonKey: string;
} {
  void _source;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !anonKey) {
    throw new Error('A autenticação do Supabase não está configurada.');
  }

  return { url, anonKey };
}
