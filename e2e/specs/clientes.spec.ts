import { test, expect } from "@playwright/test";

import { cleanupRecords, login } from "../helpers";

test.beforeEach(async ({ page }) => {
  await login(page);
  await page.goto("/clientes");
  await expect(
    page.getByRole("heading", { name: "Clientes" }).filter({ visible: true }).first()
  ).toBeVisible();
});

test("cria um cliente e vê-o na lista", async ({ page }) => {
  const nome = `Cliente E2E ${Date.now()}`;

  await page.getByRole("button", { name: "Novo Cliente" }).click();
  const form = page.locator("form#cliente-form");
  await form.getByPlaceholder("Ex.: Kianda Logística, Lda.").fill(nome);
  await form.getByPlaceholder("10 dígitos").fill("5419990001");
  await form.getByPlaceholder("+244 923 000 000").fill("+244 923 111 222");
  await form.getByPlaceholder("email@empresa.ao").fill("e2e@cliente.ao");
  await form.getByPlaceholder("Rua, número, bairro, município").fill("Luanda, Talatona");

  await page.getByRole("button", { name: "Guardar cliente" }).click();

  await expect(
    page.getByText(nome).filter({ visible: true }).first()
  ).toBeVisible();
  await expect(
    page.getByText("Cliente criado", { exact: false }).filter({ visible: true }).first()
  ).toBeVisible();

  await cleanupRecords(page.request, {
    listUrl: "/api/clients",
    basePath: "/api/clients",
    field: "nome",
    prefix: "Cliente E2E ",
  });
});

test("pesquisa um cliente existente", async ({ page }) => {
  const pesquisa = page.getByPlaceholder("Nome, NIF, telefone ou email...");
  await pesquisa.fill("ANGOLA TELECOM");
  await expect(
    page.getByText("ANGOLA TELECOM, S.A.").filter({ visible: true }).first()
  ).toBeVisible();

  await pesquisa.fill("cliente-inexistente-xyz");
  await expect(
    page.getByText("Sem resultados").filter({ visible: true }).first()
  ).toBeVisible();
});

test("valida campos obrigatórios ao criar cliente", async ({ page }) => {
  await page.getByRole("button", { name: "Novo Cliente" }).click();
  await page.getByRole("button", { name: "Guardar cliente" }).click();

  await expect(page.getByText("Nome é obrigatório")).toBeVisible();
  await expect(page.getByText("NIF é obrigatório").first()).toBeVisible();
  await expect(page.getByText("Telefone é obrigatório")).toBeVisible();
});
