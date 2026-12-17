import { test, expect } from "@playwright/test";

import { login, resetMock } from "../helpers";

test.beforeEach(async ({ request, page }) => {
  await resetMock(request);
  await login(page);
  await page.goto("/configuracoes");
  await page.waitForLoadState("networkidle");
  await expect(page.locator("#telefone").first()).toBeVisible();
  // O formulário é remontado quando o store recebe a empresa; esperar que
  // essa transição termine evita perder o preenchimento seguinte.
  await page.waitForTimeout(1_000);
});

test("guarda alterações dos dados da empresa e persiste após reload", async ({
  page,
}) => {
  const telefone = "+244 923 777 888";
  const input = page.locator("#telefone").filter({ visible: true }).first();
  // Repetir até o React registar a alteração (evita correr antes da hidratação
  // ou de um remount causado pelo carregamento dos dados da empresa).
  await expect(async () => {
    await input.fill(telefone);
    await expect(
      page.getByText("Alterações pendentes").filter({ visible: true }).first()
    ).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });

  const guardar = page
    .getByRole("button", { name: "Guardar Alterações" })
    .filter({ visible: true })
    .first();
  await expect(guardar).toBeEnabled();
  await guardar.click();

  await expect(
    page.getByText("Configurações guardadas com sucesso", { exact: false })
  ).toBeVisible();

  await page.reload();
  await expect(
    page.locator("#telefone").filter({ visible: true }).first()
  ).toHaveValue(telefone);
});

test("valida NIF inválido nas configurações", async ({ page }) => {
  const nif = page.locator("#nif").filter({ visible: true }).first();
  await expect(async () => {
    await nif.fill("123");
    await expect(
      page.getByText("Alterações pendentes").filter({ visible: true }).first()
    ).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });

  await expect(
    page.getByText("Formato de NIF inválido", { exact: false }).first()
  ).toBeVisible();

  // O formulário impede explicitamente guardar enquanto o NIF for inválido.
  await expect(
    page
      .getByRole("button", { name: "Guardar Alterações" })
      .filter({ visible: true })
      .first()
  ).toBeDisabled();
});
