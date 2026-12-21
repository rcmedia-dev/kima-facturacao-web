/**
 * Seed do Supabase dedicado a partir dos dados que viviam no mock
 * (db/mocks/mock-data.ts). Idempotente: pode correr mais do que uma vez.
 *
 * 1. Cria os utilizadores em Supabase Auth (senha = email, convenção do mock;
 *    ALTERAR após o primeiro login).
 * 2. Insere empresa/membership/module/settings e todo o domínio
 *    (clientes, fornecedores, artigos, séries, documentos, despesas, AGT,
 *    employees/permissões/convites) com os IDs do mock, exceto user_id/
 *    created_by, que passam para os IDs reais do Supabase Auth.
 *
 * Uso: node scripts/seed-supabase.mjs   (lê .env da raiz)
 */
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import {
  MOCK_IDS,
  MOCK_COMPANIES,
  MOCK_MEMBERSHIPS,
  MOCK_COMPANY_MODULES,
  MOCK_COMPANY_SETTINGS,
  MOCK_CLIENTES,
  MOCK_FORNECEDORES,
  MOCK_ARTIGOS,
  MOCK_SERIES,
  MOCK_DOCUMENTO_LINHAS,
  MOCK_DOCUMENTOS,
  MOCK_DESPESAS,
  MOCK_LOGS_AUDITORIA,
  MOCK_CHAVES_ASSINATURA,
  MOCK_FILA_ENVIO_AGT,
  MOCK_MOVIMENTOS_STOCK,
  MOCK_USERS,
  MOCK_USER_PERMISSIONS,
  MOCK_EMPLOYEE_INVITATIONS,
} from '../db/mocks/mock-data.ts';

// ─── .env manual ─────────────────────────────────────────────────────────────
const env = {};
for (const line of readFileSync(new URL('../.env', import.meta.url), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([\w.]+)\s*=\s*(.*)\s*$/);
  if (m && !line.trim().startsWith('#')) env[m[1]] = m[2];
}
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) throw new Error('NEXT_PUBLIC_SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY em falta no .env');

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function upsert(table, rows, onConflict, opts = {}) {
  if (!rows?.length) return;
  const { error } = await supabase.from(table).upsert(rows, { onConflict, ignoreDuplicates: !!opts.ignoreDuplicates });
  if (error) throw new Error(`seed ${table}: ${error.message}`);
  console.log(`  ${table}: ${rows.length} registo(s)`);
}

// ─── 1. Utilizadores Supabase Auth ───────────────────────────────────────────
const { data: existing, error: listError } = await supabase.auth.admin.listUsers({ perPage: 1000 });
if (listError) throw listError;
const byEmail = new Map((existing?.users || []).map((u) => [u.email?.toLowerCase(), u.id]));

const mockUserIdToRealId = new Map();
for (const u of MOCK_USERS) {
  let id = byEmail.get(u.email.toLowerCase());
  if (!id) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: u.email,
      password: u.email, // convenção mock (senha = email) — alterar no 1.º login
      email_confirm: true,
      user_metadata: { full_name: u.full_name },
    });
    if (error) throw new Error(`criar user ${u.email}: ${error.message}`);
    id = data.user.id;
    console.log(`  auth user criado: ${u.email}`);
  }
  mockUserIdToRealId.set(u.id, id);
}
const realId = (mockId) => mockUserIdToRealId.get(mockId) || mockId;
const adminRealId = realId(MOCK_IDS.user);

// ─── 2. Empresa / membership / módulo / settings ─────────────────────────────
await upsert('companies', MOCK_COMPANIES.map((c) => ({
  ...c,
  owner_id: realId(c.owner_id),
  created_by: realId(c.created_by),
  status: 'ativo',
})), 'id');

await upsert('memberships', MOCK_MEMBERSHIPS.map((x) => ({
  id: x.id,
  user_id: realId(x.user_id),
  company_id: x.company_id,
  role: x.role,
  status: x.status,
  created_at: x.created_at,
})), 'user_id,company_id', { ignoreDuplicates: true });

await upsert('company_modules', MOCK_COMPANY_MODULES, 'company_id,module_key', { ignoreDuplicates: true });
await upsert('company_settings', MOCK_COMPANY_SETTINGS, 'id');

// ─── 3. Domínio ──────────────────────────────────────────────────────────────
await upsert('clientes', MOCK_CLIENTES, 'id');
await upsert('fornecedores', MOCK_FORNECEDORES, 'id');
await upsert('artigos', MOCK_ARTIGOS, 'id');
await upsert('series_numeracao', MOCK_SERIES, 'id');
await upsert('documentos', MOCK_DOCUMENTOS.map((d) => ({
  ...d,
  created_by: d.created_by ? realId(d.created_by) : null,
  updated_by: d.updated_by ? realId(d.updated_by) : null,
})), 'id');
await upsert('documento_linhas', MOCK_DOCUMENTO_LINHAS, 'id');
await upsert('despesas', MOCK_DESPESAS, 'id');
await upsert('movimentos_stock', MOCK_MOVIMENTOS_STOCK, 'id');
await upsert('logs_auditoria', MOCK_LOGS_AUDITORIA.map((l) => ({
  ...l,
  user_id: l.user_id ? realId(l.user_id) : null,
})), 'id');
await upsert('chaves_assinatura_agt', MOCK_CHAVES_ASSINATURA.map((k) => ({
  id: k.id,
  company_id: k.company_id,
  private_key_pem: k.private_key_pem,
  public_key_pem: k.public_key_pem,
  alg: k.alg,
  criado_em: k.created_at,
  atualizado_em: k.created_at,
})), 'id');
// O trigger trg_enfileirar_documento_agt já enfileirou os documentos inseridos.
await upsert('fila_envio_agt', MOCK_FILA_ENVIO_AGT, 'documento_id', { ignoreDuplicates: true });

// ─── 4. Funcionários, permissões e convites ──────────────────────────────────
const statusFinal = (s) => (s === 'ativo' ? 'ativo' : 'inativo'); // mock 'pendente' → 'inativo' (CHECK 006)
await upsert('employees', MOCK_USERS.map((u) => ({
  id: randomUUID(),
  company_id: u.company_id,
  user_id: realId(u.id),
  auth_source: 'faturas',
  email: u.email,
  full_name: u.full_name,
  status: statusFinal(u.status),
  created_at: u.created_at,
  updated_at: u.updated_at,
})), 'company_id,user_id,auth_source');

await upsert('employee_permissions', MOCK_USER_PERMISSIONS.map((p) => ({
  company_id: p.company_id,
  user_id: realId(p.user_id),
  auth_source: 'faturas',
  permission_code: p.permission_code,
})), 'company_id,user_id,auth_source,permission_code', { ignoreDuplicates: true });

await upsert('employee_invitations', MOCK_EMPLOYEE_INVITATIONS.map((i) => ({
  ...i,
  invited_by: realId(i.invited_by),
})), 'id', { ignoreDuplicates: true });

console.log('\nSeed concluído. Contas (senha = email, alterar no 1.º login):');
for (const u of MOCK_USERS) console.log(`  ${u.email}  (empresa acesso: ${u.status === 'ativo' ? 'ativo' : 'inativo/pendente'})`);
void adminRealId;
