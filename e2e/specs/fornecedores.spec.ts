import { test, expect } from "@playwright/test";

import { login, resetMock } from "../helpers";

test.beforeEach(async ({ request, page }) => {
  await resetMock(request);
  await login(page);
  await page.goto("/fornecedores");
  await expect(
    page
      .getByRole("heading", { name: "Fornecedores" })
      .filter({ visible: true })
      .first()
  ).toBeVisible();
});

test("cria um fornecedor e vê-o na lista", async ({ page }) => {
  const nome = `Fornecedor E2E ${Date.now()}`;

  await page.getByRole("button", { name: "Novo Fornecedor" }).click();
  const form = page.locator("form#fornecedor-form");
  await form.getByPlaceholder("Ex.: Kianda Distribuição, Lda.").fill(nome);
  await form.getByPlaceholder("10 dígitos").fill("5419990002");
  await form.getByPlaceholder("+244 923 000 000").fill("+244 923 333 444");
  await form.getByPlaceholder("email@fornecedor.ao").fill("e2e@fornecedor.ao");
  await form
    .getByPlaceholder("Rua, número, bairro, município")
    .fill("Luanda, Viana");

  await page.getByRole("button", { name: "Guardar fornecedor" }).click();

  await expect(
    page.getByText(nome).filter({ visible: true }).first()
  ).toBeVisible();
  await expect(
    page.getByText("Fornecedor criado", { exact: false }).filter({ visible: true }).first()
  ).toBeVisible();
});
