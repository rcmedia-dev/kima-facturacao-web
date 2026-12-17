import { expect, type Page, type APIRequestContext } from "@playwright/test";

export const ADMIN_EMAIL = "admin@kima.ao";
export const ADMIN_PASSWORD = "admin@kima.ao";

const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:3100";

export const E2E_ROLE_COOKIE = "e2e-role";
export type E2ERole =
  | "admin"
  | "financeiro"
  | "comercial"
  | "consulta"
  | "sem-acesso";

export function roleCookie(role: E2ERole) {
  return { name: E2E_ROLE_COOKIE, value: role, url: BASE_URL };
}

export function roleHeaders(role: E2ERole) {
  return { cookie: `${E2E_ROLE_COOKIE}=${role}` };
}

/** Repõe os dados mock no servidor de testes. */
export async function resetMock(request: APIRequestContext) {
  const response = await request.post("/api/e2e/reset");
  expect(response.ok(), "reset do mock deve responder 200").toBeTruthy();
}

/** Inicia sessão pela UI (mock: qualquer palavra-passe é aceite). */
export async function loginAs(page: Page, role: E2ERole) {
  await page.context().addCookies([roleCookie(role)]);
  await login(page);
}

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

/** Remove da lista erros conhecidos e ruidosos do modo mock/dev. */
export function unexpectedErrors(errors: string[]): string[] {
  const ignored = [
    "favicon.ico",
    "Download the React DevTools",
    "Failed to load resource: the server responded with a status of 404",
  ];
  return errors.filter(
    (message) => !ignored.some((fragment) => message.includes(fragment))
  );
}
