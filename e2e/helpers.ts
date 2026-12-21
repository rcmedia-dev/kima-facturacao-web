import type { Page, APIRequestContext } from "@playwright/test";

export const ADMIN_EMAIL = "admin@kima.ao";
export const ADMIN_PASSWORD = "admin@kima.ao";

/**
 * Contas reais criadas pelo seed do Supabase (senha = email).
 * Ver scripts/seed-supabase.mjs e db/mocks/mock-data.ts.
 */
export const E2E_USERS = {
  admin: { email: "admin@kima.ao", password: "admin@kima.ao" },
  bruno: { email: "bruno@kima.ao", password: "bruno@kima.ao" },
  maria: { email: "maria@kima.ao", password: "maria@kima.ao" },
  rita: { email: "rita@kima.ao", password: "rita@kima.ao" },
} as const;

export type E2ERole = keyof typeof E2E_USERS;

/** Inicia sessão pela UI com email e palavra-passe reais do Supabase. */
export async function login(
  page: Page,
  email = ADMIN_EMAIL,
  password = ADMIN_PASSWORD
) {
  await page.goto("/login");
  await page.locator("#loginEmail").fill(email);
  await page.locator("#loginPassword").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL("**/dashboard", { timeout: 30_000 });
}

/** Inicia sessão com uma conta real do seed (senha = email). */
export async function loginAs(page: Page, role: E2ERole) {
  const user = E2E_USERS[role];
  await login(page, user.email, user.password);
}

/** Recolhe erros de página/consola não tratados. */
export function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(`console: ${message.text()}`);
    }
  });
  return errors;
}

/** Remove da lista erros conhecidos e ruidosos do modo dev. */
export function unexpectedErrors(errors: string[]): string[] {
  const ignored = [
    "favicon.ico",
    "Download the React DevTools",
    "Failed to load resource: the server responded with a status of 404",
    // Avisos do overlay de desenvolvimento do Next.js (não aparecem em build
    // de produção) quando as rotas são visitadas em sequência.
    "Hydration failed because the server rendered HTML didn't match the client",
    "Can't perform a React state update on a component that hasn't mounted yet",
    "Encountered a script tag while rendering React component",
  ];
  return errors.filter(
    (message) => !ignored.some((fragment) => message.includes(fragment))
  );
}

type ListItem = Record<string, unknown>;

/**
 * Apaga registos criados pelo teste (prefixo no nome/descrição) para não
 * deixar dados órfãos no Supabase real. Usa `page.request`, que partilha os
 * cookies da sessão do administrador.
 */
export async function cleanupRecords(
  request: APIRequestContext,
  options: {
    listUrl: string;
    basePath: string;
    field: string;
    prefix: string;
  }
): Promise<void> {
  const response = await request.get(`${options.listUrl}?limit=200`);
  if (!response.ok()) return;
  const body = (await response.json()) as { data?: ListItem[] };
  const created = (body.data || []).filter((item) =>
    String(item[options.field] ?? "").startsWith(options.prefix)
  );
  for (const item of created) {
    await request.delete(`${options.basePath}/${String(item.id)}`);
  }
}

/** Revoga convites de teste pendentes (prefixo no email). */
export async function cleanupInvitations(
  request: APIRequestContext,
  emailPrefix: string
): Promise<void> {
  const response = await request.get("/api/utilizadores");
  if (!response.ok()) return;
  const body = (await response.json()) as {
    invitations?: Array<{ id: string; email?: string }>;
  };
  for (const invitation of body.invitations || []) {
    if (invitation.email?.startsWith(emailPrefix)) {
      await request.delete("/api/utilizadores", {
        data: { invitationId: invitation.id },
      });
    }
  }
}

