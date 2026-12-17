import { test, expect } from "@playwright/test";

import { login, resetMock } from "../helpers";

test.beforeEach(async ({ request, page }) => {
  await resetMock(request);
  await login(page);
  await page.goto("/artigos");
  await expect(
    page
      .getByRole("heading", { name: /Artigos/ })
      .filter({ visible: true })
      .first()
  ).toBeVisible();
});

test("cria um artigo e vê-o no catálogo", async ({ page }) => {
  const descricao = `Artigo E2E ${Date.now()}`;

  await page.getByRole("button", { name: "Novo Artigo" }).click();
  const form = page.locator("form#artigo-form");
  await form
    .getByPlaceholder("Ex.: Computador Portátil Dell Inspiron 15")
    .fill(descricao);
  await form.getByPlaceholder("0,00").fill("125000");
  await page.getByRole("button", { name: "Guardar artigo" }).click();

  await expect(
    page.getByText(descricao).filter({ visible: true }).first()
  ).toBeVisible();
  await expect(
    page.getByText("Produto criado", { exact: false }).filter({ visible: true }).first()
  ).toBeVisible();
});

test("valida descrição obrigatória no artigo", async ({ page }) => {
  await page.getByRole("button", { name: "Novo Artigo" }).click();
  await page.getByRole("button", { name: "Guardar artigo" }).click();
  await expect(
    page.getByText("Descrição é obrigatória").filter({ visible: true }).first()
  ).toBeVisible();
});
