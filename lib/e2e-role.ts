/**
 * Roles de teste E2E.
 *
 * Este módulo só produz efeito quando o servidor corre com E2E_TEST_MODE=1 e
 * USE_MOCK_DB=true. Em produção/dev normal devolve sempre null.
 *
 * O cookie `e2e-role` permite simular um funcionário com um subconjunto de
 * permissões sem alterar os dados mock nem a sessão real.
 */

import { ALL_PERMISSIONS } from '@/lib/permissions';
import { USE_MOCK_DB } from '@/lib/mock-mode';
import type { Permission } from '@/lib/types';

export const E2E_ROLE_COOKIE = 'e2e-role';

export type E2ERole =
  | 'admin'
  | 'financeiro'
  | 'comercial'
  | 'consulta'
  | 'sem-acesso';

export interface E2ERoleProfile {
  role: E2ERole;
  userId: string;
  email: string;
  isOwner: boolean;
  permissions: Permission[];
}

const PERFIL_FINANCEIRO: Permission[] = [
  'dashboard.view',
  'invoices.view',
  'invoices.create',
  'invoices.update',
  'invoices.delete',
  'customers.view',
  'customers.manage',
  'suppliers.view',
  'articles.view',
  'expenses.view',
  'expenses.manage',
  'reports.view',
];

const PERFIL_COMERCIAL: Permission[] = [
  'dashboard.view',
  'invoices.view',
  'invoices.create',
  'customers.view',
  'customers.manage',
  'articles.view',
];

const PERFIL_CONSULTA: Permission[] = ['dashboard.view', 'invoices.view'];

const PERFIS: Record<E2ERole, Omit<E2ERoleProfile, 'role'>> = {
  admin: {
    userId: 'e2e-admin',
    email: 'admin@kima.ao',
    isOwner: true,
    permissions: ALL_PERMISSIONS,
  },
  financeiro: {
    userId: 'e2e-financeiro',
    email: 'financeiro@kima.ao',
    isOwner: false,
    permissions: PERFIL_FINANCEIRO,
  },
  comercial: {
    userId: 'e2e-comercial',
    email: 'comercial@kima.ao',
    isOwner: false,
    permissions: PERFIL_COMERCIAL,
  },
  consulta: {
    userId: 'e2e-consulta',
    email: 'consulta@kima.ao',
    isOwner: false,
    permissions: PERFIL_CONSULTA,
  },
  'sem-acesso': {
    userId: 'e2e-sem-acesso',
    email: 'sem-acesso@kima.ao',
    isOwner: false,
    permissions: [],
  },
};

function lerCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() === name) {
      return decodeURIComponent(part.slice(separator + 1).trim());
    }
  }
  return undefined;
}

export function getE2ERoleProfile(request: Request): E2ERoleProfile | null {
  if (process.env.E2E_TEST_MODE !== '1' || !USE_MOCK_DB) return null;

  const role = lerCookie(request, E2E_ROLE_COOKIE) as E2ERole | undefined;
  if (!role || !(role in PERFIS)) return null;

  return { role, ...PERFIS[role] };
}
