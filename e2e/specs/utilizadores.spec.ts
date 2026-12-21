import { test, expect } from "@playwright/test";

import { cleanupInvitations, login } from "../helpers";

test.beforeEach(async ({ page }) => {
  await login(page);
  await page.goto("/utilizadores");
  await expect(
    page.getByRole("heading", { name: "Utilizadores" }).first()
  ).toBeVisible();
});

test("convida um funcionário com permissões personalizadas", async ({ page }) => {
  const email = `funcionario.e2e.${Date.now()}@kima.ao`;

  await page.getByRole("button", { name: "Convidar funcionário" }).click();
  await expect(page.getByText("Defina os dados e as áreas")).toBeVisible();

  await page.getByLabel("Nome completo").fill("Funcionário E2E");
  await page.getByLabel("Email", { exact: true }).fill(email);

  await expect(page.getByText("1 de 18")).toBeVisible();

  await page.getByRole("button", { name: "Criar faturas" }).click();
  await expect(page.getByText("2 de 18")).toBeVisible();

  await page.getByRole("button", { name: "Selecionar tudo" }).click();
  await expect(page.getByText("18 de 18")).toBeVisible();
  await expect(page.getByText("18 permissões selecionadas")).toBeVisible();

  await page.getByRole("button", { name: "Gerar convite" }).click();

  await expect(page.getByText("Convite pronto a enviar")).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();
  const link = page.locator("code");
  await expect(link).toContainText("/primeiro-acesso?token=");

  await page
    .locator("button", { hasText: /^Fechar$/ })
    .filter({ visible: true })
    .first()
    .click();

  await expect(
    page.getByText(email).filter({ visible: true }).first()
  ).toBeVisible();
  await expect(
    page.getByText("Convites pendentes").filter({ visible: true }).first()
  ).toBeVisible();

  await cleanupInvitations(page.request, "funcionario.e2e.");
});

test("rejeita email de funcionário já existente", async ({ page }) => {
  await page.getByRole("button", { name: "Convidar funcionário" }).click();
  await page.getByLabel("Nome completo").fill("Funcionário E2E");
  await page.getByLabel("Email", { exact: true }).fill("bruno@kima.ao");
  await page.getByRole("button", { name: "Gerar convite" }).click();

  await expect(
    page
      .getByText("já pertence a um funcionário", { exact: false })
      .filter({ visible: true })
      .first()
  ).toBeVisible();
  await expect(page.getByText("Defina os dados e as áreas")).toBeVisible();
});
