/**
 * POST /api/signup
 *
 * Registo standalone (sem Kima Hub): cria utilizador Supabase Auth +
 * empresa + membership owner + módulo faturas ativo + settings por omissão.
 * Corpo: { nif, empresa, email, password }
 */
import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { db } from '@/db/client';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { validarNIFAngolano } from '@/lib/utils';
import { normalizarErro } from '@/lib/utils';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 });
  }

  const dados = (body ?? {}) as Record<string, unknown>;
  const nif = String(dados.nif || '').trim().toUpperCase();
  const empresa = String(dados.empresa || '').trim();
  const email = String(dados.email || '').trim().toLowerCase();
  const password = String(dados.password || '');

  const validacao = validarNIFAngolano(nif);
  if (!validacao.valido) {
    return NextResponse.json(
      { error: validacao.mensagem || 'NIF inválido.' },
      { status: 400 }
    );
  }
  if (empresa.length < 2) {
    return NextResponse.json(
      { error: 'Indique a designação social da empresa.' },
      { status: 400 }
    );
  }
  if (!email.includes('@')) {
    return NextResponse.json({ error: 'Introduza um email válido.' }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: 'A palavra-passe deve ter pelo menos 8 caracteres.' },
      { status: 400 }
    );
  }

  const { data: existente } = await db
    .schema('public')
    .from('companies')
    .select('id')
    .eq('nif', nif)
    .maybeSingle();
  if (existente) {
    return NextResponse.json(
      { error: 'Já existe uma empresa registada com este NIF. Inicie sessão.' },
      { status: 409 }
    );
  }

  const admin = createSupabaseAdminClient('faturas');
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: empresa },
  });
  if (createError || !created?.user) {
    const msg = createError?.message || 'Não foi possível criar a conta.';
    const status = msg.toLowerCase().includes('already') ? 409 : 400;
    return NextResponse.json(
      {
        error:
          status === 409
            ? 'Já existe uma conta com este email. Inicie sessão.'
            : msg,
      },
      { status }
    );
  }
  const userId = created.user.id;

  const companyCode = `${nif.slice(0, 4)}-${randomBytes(2).toString('hex').toUpperCase()}`;
  const { data: company, error: companyError } = await db
    .schema('public')
    .from('companies')
    .insert({
      name: empresa,
      nif,
      company_code: companyCode,
      status: 'ativo',
      owner_id: userId,
      created_by: userId,
    })
    .select('id')
    .single();

  if (companyError || !company) {
    await admin.auth.admin.deleteUser(userId).catch(() => undefined);
    return NextResponse.json(
      { error: normalizarErro(companyError).mensagem || 'Não foi possível criar a empresa.' },
      { status: 500 }
    );
  }

  const companyId = company.id;
  const inserts: Array<PromiseLike<{ error: unknown }>> = [
    db.schema('public').from('memberships').insert({
      user_id: userId,
      company_id: companyId,
      role: 'owner',
      status: 'ativo',
    }),
    db.schema('public').from('company_modules').insert({
      company_id: companyId,
      module_key: 'faturas',
      status: 'ativo',
      plan: 'free',
    }),
    db.from('company_settings').insert({
      company_id: companyId,
      settings: {
        morada: '',
        telefone: '',
        email,
        website: '',
        logo_url: null,
        modelo_documento: 'classico',
        cor_primaria: '#2563EB',
        conta_bancaria: '',
        banco: '',
        inscricao_social: '',
        nif_regional: '',
        software_nome: 'Kima Facturação',
        software_certificacao_numero: 'não definido',
        dias_vencimento_padrao: 30,
        updated_at: new Date().toISOString(),
      },
    }),
  ];

  for (const pending of inserts) {
    const { error } = await pending;
    if (error) {
      console.error('[API /signup] erro a inicializar empresa:', error);
      return NextResponse.json(
        { error: 'Conta criada, mas a inicialização da empresa falhou. Contacte o suporte.' },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ success: true, companyId });
}
