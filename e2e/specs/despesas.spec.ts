import { test, expect } from "@playwright/test";

import { login, resetMock } from "../helpers";

test.beforeEach(async ({ request, page }) => {
  await resetMock(request);
  await login(page);
  await page.goto("/despesas");
  await expect(
    page.getByRole("heading", { name: "Despesas" }).filter({ visible: true }).first()
  ).toBeVisible();
});

test("cria uma despesa e vê-a na lista", async ({ page }) => {
  const descricao = `Despesa E2E ${Date.now()}`;

  await page.getByRole("button", { name: "Nova Despesa" }).click();
  const form = page.locator("form#despesa-form-inline");
  await form
    .getByPlaceholder("Ex.: Compra de material de escritório")
    .fill(descricao);
  await form.getByPlaceholder("Ex.: 185.000,00").fill("50000");
  await page.getByRole("button", { name: "Guardar despesa" }).click();

  await expect(
    page.getByText(descricao).filter({ visible: true }).first()
  ).toBeVisible();
  await expect(
    page.getByText("Despesa criada", { exact: false }).filter({ visible: true }).first()
  ).toBeVisible();
});

test("valida descrição obrigatória na despesa", async ({ page }) => {
  await page.getByRole("button", { name: "Nova Despesa" }).click();
  await page.getByRole("button", { name: "Guardar despesa" }).click();
  await expect(
    page.getByText("Descrição é obrigatória").filter({ visible: true }).first()
  ).toBeVisible();
});
