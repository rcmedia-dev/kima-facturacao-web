import { createClient } from '@supabase/supabase-js';
import type { SupabaseAuthSource } from '@/lib/auth-source';

export function createSupabaseAdminClient(_source: SupabaseAuthSource = 'faturas') {
  void _source;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'As credenciais administrativas do Supabase não estão configuradas.'
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}
