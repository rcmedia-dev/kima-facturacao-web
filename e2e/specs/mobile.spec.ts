import { test, expect } from "@playwright/test";

import { login, resetMock } from "../helpers";

const MOBILE = { width: 390, height: 844 };

test.use({ viewport: MOBILE });

test.beforeEach(async ({ request }) => {
  await resetMock(request);
});

test("dashboard móvel não tem overflow horizontal", async ({ page }) => {
  await login(page);
  await expect(
    page.getByText("Faturado este mês").filter({ visible: true }).first()
  ).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("abre a modal de convite em bottom sheet no móvel", async ({ page }) => {
  await login(page);
  await page.goto("/utilizadores");
  await page.getByRole("button", { name: "Convidar", exact: true }).click();

  await expect(page.getByText("Defina os dados e as áreas")).toBeVisible();
  await expect(page.getByLabel("Nome completo")).toBeVisible();

  const modalBox = await page
    .locator('[role="dialog"]')
    .first()
    .boundingBox();
  expect(modalBox?.width).toBeLessThanOrEqual(MOBILE.width);
});
