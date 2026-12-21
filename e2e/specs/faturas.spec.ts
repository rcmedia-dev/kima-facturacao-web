import { test, expect } from "@playwright/test";

import { login } from "../helpers";

test.beforeEach(async ({ page }) => {
  await login(page);
  await page.goto("/faturas");
  await expect(
    page
      .getByRole("heading", { name: /Faturas/ })
      .filter({ visible: true })
      .first()
  ).toBeVisible();
});

test("lista documentos existentes", async ({ page }) => {
  await expect(
    page.getByText("ANGOLA TELECOM, S.A.").filter({ visible: true }).first()
  ).toBeVisible();
});

test("emite uma fatura com cliente e artigo", async ({ page }) => {
  // A rota /faturas/nova é compilada a pedido no modo dev.
  test.setTimeout(120_000);
  await page.locator("#faturas-btn-nova").click();
  await page.waitForURL("**/faturas/nova", { timeout: 60_000 });
  await expect(
    page.getByRole("heading", { name: /Nova Fatura/ }).first()
  ).toBeVisible({ timeout: 30_000 });

  // Passo 1 — cliente
  await page
    .getByText("Escolha um cliente da lista...")
    .filter({ visible: true })
    .first()
    .click();
  await page.getByRole("option", { name: /ANGOLA TELECOM/ }).click();
  await page.getByRole("button", { name: /Próximo: Artigos/ }).click();

  // Passo 2 — artigo e linha
  await page
    .getByText("Escolha um artigo ou serviço...")
    .filter({ visible: true })
    .first()
    .click();
  await page.getByRole("option", { name: /PROD-001/ }).click();
  await page.getByRole("button", { name: "Adicionar Linha" }).click();
  await expect(page.getByText("Nenhuma linha adicionada ainda")).toHaveCount(0);
  await page.getByRole("button", { name: /Próximo: Rever e Emitir/ }).click();

  // Passo 3 — emitir
  await page.getByRole("button", { name: /Emitir .* Agora/ }).click();

  await page.waitForURL(/\/faturas\/[0-9a-f-]{36}/, { timeout: 30_000 });
  await expect(page.getByText("Fatura", { exact: false }).first()).toBeVisible();
});
