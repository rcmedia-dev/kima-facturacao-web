import { test, expect, type APIRequestContext, type Page } from "@playwright/test";

import { loginAs } from "../helpers";

async function verificarSidebar(
  page: Page,
  visiveis: string[],
  ocultos: string[]
) {
  const nav = page.locator("aside nav");
  for (const label of visiveis) {
    await expect(nav.getByRole("link", { name: label, exact: false })).toHaveCount(1);
  }
  for (const label of ocultos) {
    await expect(nav.getByRole("link", { name: label, exact: false })).toHaveCount(0);
  }
}

async function criarCliente(request: APIRequestContext, role: string) {
  return request.post("/api/clients", {
    data: {
      nome: `Cliente Role ${role} ${Date.now()}`,
      nif: "5419990010",
      morada: "Luanda",
      telefone: "+244 923 000 111",
      email: `role.${role}.${Date.now()}@cliente.ao`,
      tipo: "PJ",
      ativo: true,
    },
  });
}

async function criarDespesa(request: APIRequestContext, role: string) {
  return request.post("/api/expenses", {
    data: {
      descricao: `Despesa Role ${role} ${Date.now()}`,
      categoria: "Geral",
      valor: 10000,
      taxaIVA: "14",
      data: "2026-12-11",
      formaPagamento: "Numerário",
      estado: "Paga",
    },
  });
}

test("permissions API devolve exatamente as permissões do Bruno", async ({
  page,
}) => {
  await loginAs(page, "bruno");

  const response = await page.request.get("/api/auth/permissions");
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  expect(body.isOwner).toBe(false);
  expect(body.email).toBe("bruno@kima.ao");
  expect(body.permissions.sort()).toEqual(
    [
      "customers.view",
      "dashboard.view",
      "invoices.create",
      "invoices.view",
    ].sort()
  );
});

test("permissions API do administrador devolve todas as permissões", async ({
  page,
}) => {
  await loginAs(page, "admin");

  const response = await page.request.get("/api/auth/permissions");
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  expect(body.isOwner).toBe(true);
  expect(body.email).toBe("admin@kima.ao");
  expect(body.permissions).toHaveLength(18);
  expect(body.permissions).toContain("users.manage");
  expect(body.permissions).toContain("settings.manage");
});

test.describe("sidebar", () => {
  test("administrador vê todos os separadores", async ({ page }) => {
    await loginAs(page, "admin");
    await verificarSidebar(
      page,
      [
        "Dashboard",
        "Documentos",
        "Clientes",
        "Fornecedores",
        "Artigos & Serviços",
        "Despesas",
        "Relatórios",
        "Configurações",
        "Utilizadores",
      ],
      []
    );
    const nav = page.locator("aside nav");
    await expect(nav.getByText("Gestão", { exact: true })).toBeVisible();
    await expect(nav.getByText("Financeiro", { exact: true })).toBeVisible();
    await expect(nav.getByText("Sistema", { exact: true })).toBeVisible();
  });

  test("bruno só vê dashboard, documentos e clientes", async ({ page }) => {
    await loginAs(page, "bruno");
    await verificarSidebar(
      page,
      ["Dashboard", "Documentos", "Clientes"],
      [
        "Fornecedores",
        "Artigos & Serviços",
        "Despesas",
        "Relatórios",
        "Configurações",
        "Utilizadores",
      ]
    );
    const nav = page.locator("aside nav");
    await expect(nav.getByText("Gestão", { exact: true })).toBeVisible();
    await expect(nav.getByText("Financeiro", { exact: true })).toHaveCount(0);
    await expect(nav.getByText("Sistema", { exact: true })).toHaveCount(0);
  });

  test("maria só vê dashboard, documentos e relatórios", async ({ page }) => {
    await loginAs(page, "maria");
    await verificarSidebar(
      page,
      ["Dashboard", "Documentos", "Relatórios"],
      [
        "Clientes",
        "Fornecedores",
        "Artigos & Serviços",
        "Despesas",
        "Configurações",
        "Utilizadores",
      ]
    );
    const nav = page.locator("aside nav");
    await expect(nav.getByText("Gestão", { exact: true })).toHaveCount(0);
    await expect(nav.getByText("Financeiro", { exact: true })).toBeVisible();
    await expect(nav.getByText("Sistema", { exact: true })).toHaveCount(0);
  });

  test("rita (funcionário inativo) é recusada no login", async ({ page }) => {
    await page.goto("/login");
    await page.locator("#loginEmail").fill("rita@kima.ao");
    await page.locator("#loginPassword").fill("rita@kima.ao");
    await page.getByRole("button", { name: "Entrar" }).click();

    await expect(
      page.getByText(
        "Esta conta ainda não tem acesso a uma empresa no Kima Financeiro."
      )
    ).toBeVisible({ timeout: 30_000 });
    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator("aside nav").getByRole("link")).toHaveCount(0);
  });
});

test.describe("ações e APIs", () => {
  test("bruno é recusado a criar clientes, despesas e artigos", async ({
    page,
  }) => {
    await loginAs(page, "bruno");

    expect((await page.request.get("/api/clients")).status()).toBe(200);
    expect((await page.request.get("/api/invoices")).status()).toBe(200);
    expect((await criarCliente(page.request, "bruno")).status()).toBe(403);
    expect((await criarDespesa(page.request, "bruno")).status()).toBe(403);
    expect((await page.request.get("/api/expenses")).status()).toBe(403);
    expect((await page.request.get("/api/products")).status()).toBe(403);
    expect((await page.request.get("/api/utilizadores")).status()).toBe(403);
  });

  test("bruno não abre páginas sem permissão", async ({ page }) => {
    await loginAs(page, "bruno");

    for (const path of [
      "/despesas",
      "/utilizadores",
      "/configuracoes",
      "/artigos",
      "/relatorios",
    ]) {
      await page.goto(path);
      await page.waitForURL("**/acesso-negado");
      await expect(
        page.getByRole("heading", { name: "Acesso Negado" })
      ).toBeVisible();
    }

    await page.goto("/clientes");
    await expect(
      page.getByRole("heading", { name: "Clientes" }).first()
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Novo Cliente" })
    ).toHaveCount(0);

    await page.goto("/faturas/nova");
    await expect(
      page.getByRole("heading", { name: /Nova Fatura/ }).first()
    ).toBeVisible();
  });

  test("maria não abre páginas de gestão", async ({ page }) => {
    await loginAs(page, "maria");

    for (const path of [
      "/clientes",
      "/despesas",
      "/artigos",
      "/configuracoes",
      "/utilizadores",
    ]) {
      await page.goto(path);
      await page.waitForURL("**/acesso-negado");
      await expect(
        page.getByRole("heading", { name: "Acesso Negado" })
      ).toBeVisible();
    }

    await page.goto("/relatorios");
    await expect(
      page.getByRole("heading", { name: "Relatórios" }).first()
    ).toBeVisible();

    await page.goto("/faturas");
    await expect(
      page.getByRole("heading", { name: "Faturas & Documentos" }).first()
    ).toBeVisible();
  });

  test("maria vê documentos mas sem botões de escrita nas faturas", async ({
    page,
  }) => {
    await loginAs(page, "maria");
    await page.goto("/faturas");

    await expect(
      page.getByRole("heading", { name: "Faturas & Documentos" }).first()
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Novo Documento" })
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Ações da fatura" })
    ).toHaveCount(0);
  });

  test("maria é recusada nas APIs de clientes, artigos, despesas e utilizadores", async ({
    page,
  }) => {
    await loginAs(page, "maria");

    expect((await page.request.get("/api/clients")).status()).toBe(403);
    expect((await criarCliente(page.request, "maria")).status()).toBe(403);
    expect((await page.request.get("/api/products")).status()).toBe(403);
    expect((await criarDespesa(page.request, "maria")).status()).toBe(403);
    expect((await page.request.get("/api/utilizadores")).status()).toBe(403);
    expect((await page.request.get("/api/invoices")).status()).toBe(200);
  });

  test("pedidos sem sessão são recusados nas APIs de dados", async ({
    request,
  }) => {
    for (const url of [
      "/api/clients",
      "/api/invoices",
      "/api/expenses",
      "/api/products",
    ]) {
      const response = await request.get(url);
      expect(response.status(), url).toBe(401);
    }
  });

  test("pedido sem sessão a página protegida redireciona para o login", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await page.waitForURL("**/login**");
    await expect(
      page.getByRole("heading", { name: "Bem-vindo de volta" })
    ).toBeVisible();
  });
});
