import { test, expect } from "@playwright/test";

import { login, resetMock } from "../helpers";

test.beforeEach(async ({ request }) => {
  await resetMock(request);
});

test("dashboard mostra KPIs e documentos recentes", async ({ page }) => {
  await login(page);
  await expect(page.getByText("Faturado (mês)")).toBeVisible();
  await expect(
    page.getByText("Documentos recentes").filter({ visible: true }).first()
  ).toBeVisible();
  await expect(
    page.getByText("ANGOLA TELECOM, S.A.").filter({ visible: true }).first()
  ).toBeVisible();
});

test("relatórios mostram filtros e exportação", async ({ page }) => {
  await login(page);
  await page.goto("/relatorios");
  await expect(
    page.getByRole("heading", { name: "Relatórios" }).filter({ visible: true }).first()
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Exportar CSV/ })).toBeVisible();
});
