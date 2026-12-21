/**
 * Wrapper fino sobre @supabase/ssr.
 * Substitui importações diretas de "@supabase/ssr" nos componentes client-side,
 * preenchendo URL/chave a partir do ambiente quando não são passadas.
 *
 * Uso: import { createBrowserClient } from '@/lib/supabase-ssr';
 */

import {
  createBrowserClient as realCreateBrowserClient,
  createServerClient as realCreateServerClient,
} from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getKimaCookieDomain } from '@/lib/kima-cookie-domain';

export function createBrowserClient(
  supabaseUrl?: string,
  supabaseKey?: string
): SupabaseClient {
  const url =
    supabaseUrl ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    '';
  const key =
    supabaseKey ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    '';
  const hostname =
    typeof window !== 'undefined' ? window.location.hostname : '';
  const domain = hostname ? getKimaCookieDomain(hostname) : undefined;
  const secure =
    typeof window !== 'undefined' && window.location.protocol === 'https:';
  return realCreateBrowserClient(url, key, {
    cookieOptions: {
      path: '/',
      sameSite: 'lax',
      secure,
      ...(domain ? { domain } : {}),
    },
  });
}

export function createServerClient(
  supabaseUrl: string,
  supabaseKey: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  options: any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): any {
  return realCreateServerClient(supabaseUrl, supabaseKey, options);
}
