import { test, expect } from "@playwright/test";

import { collectPageErrors, login, unexpectedErrors } from "../helpers";

const MAIN_ROUTES = [
  { path: "/dashboard", marker: "Dashboard" },
  { path: "/faturas", marker: "Faturas" },
  { path: "/clientes", marker: "Clientes" },
  { path: "/fornecedores", marker: "Fornecedores" },
  { path: "/artigos", marker: "Artigos" },
  { path: "/despesas", marker: "Despesas" },
  { path: "/relatorios", marker: "Relatórios" },
  { path: "/configuracoes", marker: "Configurações" },
  { path: "/utilizadores", marker: "Utilizadores" },
  { path: "/agt", marker: "AGT" },
];

test("login válido entra no dashboard", async ({ page }) => {
  await login(page);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Clientes" })).toBeVisible();
});

test("login com email inválido mostra validação e não navega", async ({
  page,
}) => {
  await page.goto("/login");
  await page.locator("#loginEmail").fill("sem-arroba");
  await page.locator("#loginPassword").fill("qualquer");
  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(page.getByText("Introduza um email válido.")).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test("login com palavra-passe vazia mostra validação", async ({ page }) => {
  await page.goto("/login");
  await page.locator("#loginEmail").fill("admin@kima.ao");
  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(page.getByText("Introduza a sua palavra-passe.")).toBeVisible();
});

test("rotas principais carregam sem erros de página", async ({ page }) => {
  // Percorre 10 rotas em modo dev (compilação a pedido) — dar mais tempo.
  test.setTimeout(180_000);
  const errors = collectPageErrors(page);
  await login(page);

  for (const route of MAIN_ROUTES) {
    await page.goto(route.path);
    await expect(
      page
        .getByRole("heading", { name: new RegExp(route.marker, "i") })
        .filter({ visible: true })
        .first()
    ).toBeVisible({ timeout: 30_000 });
    // Algumas páginas mantêm pedidos em segundo plano (ex.: AGT); não deixar
    // o `networkidle` bloquear o teste.
    await page
      .waitForLoadState("networkidle", { timeout: 3_000 })
      .catch(() => undefined);
  }

  expect(unexpectedErrors(errors)).toEqual([]);
});

test("navegação pela sidebar funciona", async ({ page }) => {
  await login(page);

  for (const label of ["Clientes", "Artigos & Serviços", "Despesas", "Relatórios"]) {
    await page.getByRole("link", { name: label, exact: false }).first().click();
    await expect(page.getByText(label.split(" &")[0], { exact: false }).first()).toBeVisible();
  }
});

test("terminar sessão volta ao login", async ({ page }) => {
  await login(page);
  await page.getByRole("button", { name: "Menu do utilizador" }).first().click();
  await page.getByText("Terminar Sessão").click();
  await page.waitForURL("**/login");
  await expect(page.getByRole("heading", { name: "Bem-vindo de volta" })).toBeVisible();
});
