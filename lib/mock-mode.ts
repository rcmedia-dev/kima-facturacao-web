/**
 * Interruptor global de dados.
 *
 * Enquanto `USE_MOCK_DB` for `true`, a aplicação não abre qualquer ligação
 * ao Supabase/Postgres: todas as queries (db/client), a autenticação
 * (lib/supabase, lib/supabase-ssr), o proxy de rotas e as APIs usam os
 * mocks em memória definidos em `db/mocks/`.
 *
 * Para voltar a usar a base de dados real, basta mudar para `false`
 * e configurar as variáveis NEXT_PUBLIC_SUPABASE_URL,
 * NEXT_PUBLIC_SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY.
 */
export const USE_MOCK_DB = true;
