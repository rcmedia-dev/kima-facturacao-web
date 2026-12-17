/**
 * GET /api/auth/permissions
 *
 * Devolve as permissões finais do utilizador autenticado.
 *
 * Respostas:
 *   200 { userId, companyId, isOwner, email, permissions: Permission[] }
 *   401 { error: "Não autenticado" }
 */

import { NextResponse } from 'next/server';
import { getSessaoDoRequest } from '@/lib/company';
import { buscarPermissoes } from '@/lib/auth';
import { getE2ERoleProfile } from '@/lib/e2e-role';

export async function GET(request: Request) {
  try {
    // ── 1. Ler sessão do cookie ───────────────────────────────────────────
    const sessao = await getSessaoDoRequest(request);
    if (!sessao) {
      return NextResponse.json(
        { error: 'Não autenticado.' },
        { status: 401 }
      );
    }

    // ── 2. Buscar permissões ──────────────────────────────────────────────
    // Override exclusivo dos testes E2E (cookie + E2E_TEST_MODE + mock).
    const e2eRole = getE2ERoleProfile(request);
    const permissoes = e2eRole
      ? e2eRole.permissions
      : await buscarPermissoes(
          sessao.userId,
          sessao.companyId,
          sessao.isOwner,
          sessao.authSource
        );

    // ── 4. Resposta ──────────────────────────────────────────────────────
    return NextResponse.json({
      userId: sessao.userId,
      companyId: sessao.companyId,
      isOwner: sessao.isOwner,
      email: sessao.email,
      permissions: permissoes,
    });
  } catch (error: unknown) {
    console.error('[API /auth/permissions]', error);
    return NextResponse.json(
      { error: 'Erro ao buscar permissões.' },
      { status: 500 }
    );
  }
}
