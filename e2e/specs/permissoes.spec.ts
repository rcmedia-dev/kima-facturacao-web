import { test, expect, type APIRequestContext, type Page } from "@playwright/test";

import {
  loginAs,
  resetMock,
  roleHeaders,
  type E2ERole,
} from "../helpers";

async function aguardarPermissoes(page: Page, utilizador: string) {
  await expect(
    page.getByText(utilizador, { exact: true }).filter({ visible: true }).first()
  ).toBeVisible();
}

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

async function criarCliente(request: APIRequestContext, role: E2ERole) {
  return request.post("/api/clients", {
    headers: roleHeaders(role),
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

async function criarDespesa(request: APIRequestContext, role: E2ERole) {
  return request.post("/api/expenses", {
    headers: roleHeaders(role),
    data: {
      descricao: `Despesa Role ${role}`,
      categoria: "Geral",
      valor: 10000,
      taxaIVA: "14",
      data: "2026-12-11",
      formaPagamento: "Numerário",
      estado: "Paga",
    },
  });
}

test.beforeEach(async ({ request }) => {
  await resetMock(request);
});

test("permissions API devolve exatamente as permissões da role", async ({
  request,
}) => {
  const response = await request.get("/api/auth/permissions", {
    headers: roleHeaders("comercial"),
  });
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  expect(body.isOwner).toBe(false);
  expect(body.email).toBe("comercial@kima.ao");
  expect(body.permissions.sort()).toEqual(
    [
      "articles.view",
      "customers.manage",
      "customers.view",
      "dashboard.view",
      "invoices.create",
      "invoices.view",
    ].sort()
  );
});

test.describe("sidebar", () => {
  test("financeiro vê gestão e financeiro, mas não Sistema", async ({ page }) => {
    await loginAs(page, "financeiro");
    await aguardarPermissoes(page, "financeiro");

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
      ],
      ["Configurações", "Utilizadores"]
    );
  });

  test("comercial só vê dashboard, documentos, clientes e artigos", async ({
    page,
  }) => {
    await loginAs(page, "comercial");
    await aguardarPermissoes(page, "comercial");

    await verificarSidebar(
      page,
      ["Dashboard", "Documentos", "Clientes", "Artigos & Serviços"],
      ["Fornecedores", "Despesas", "Relatórios", "Configurações", "Utilizadores"]
    );
  });

  test("consulta só vê dashboard e documentos", async ({ page }) => {
    await loginAs(page, "consulta");
    await aguardarPermissoes(page, "consulta");

    await verificarSidebar(
      page,
      ["Dashboard", "Documentos"],
      [
        "Clientes",
        "Fornecedores",
        "Artigos & Serviços",
        "Despesas",
        "Relatórios",
        "Configurações",
        "Utilizadores",
      ]
    );

    const nav = page.locator("aside nav");
    await expect(nav.getByText("Gestão", { exact: true })).toHaveCount(0);
    await expect(nav.getByText("Financeiro", { exact: true })).toHaveCount(0);
    await expect(nav.getByText("Sistema", { exact: true })).toHaveCount(0);
  });

  test("sem-acesso é encaminhado para acesso negado, sem páginas de gestão", async ({
    page,
  }) => {
    await loginAs(page, "sem-acesso");
    await page.waitForURL("**/acesso-negado");

    await expect(
      page.getByRole("heading", { name: "Acesso Negado" })
    ).toBeVisible();
    await expect(page.locator("aside nav").getByRole("link")).toHaveCount(0);
  });
});

test.describe("ações e APIs", () => {
  test("consulta é recusada na listagem e criação de clientes", async ({
    request,
  }) => {
    const listagem = await request.get("/api/clients", {
      headers: roleHeaders("consulta"),
    });
    expect(listagem.status()).toBe(403);

    const criacao = await criarCliente(request, "consulta");
    expect(criacao.status()).toBe(403);
  });

  test("consulta não abre a página de clientes", async ({ page }) => {
    await loginAs(page, "consulta");
    await page.goto("/clientes");

    await page.waitForURL("**/acesso-negado");
    await expect(
      page.getByRole("heading", { name: "Acesso Negado" })
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Novo Cliente" })).toHaveCount(0);
  });

  test("comercial não abre despesas nem a criação de utilizadores", async ({ page }) => {
    await loginAs(page, "comercial");

    await page.goto("/despesas");
    await page.waitForURL("**/acesso-negado");

    await page.goto("/utilizadores");
    await page.waitForURL("**/acesso-negado");
  });

  test("consulta não abre a criação de documentos", async ({ page }) => {
    await loginAs(page, "consulta");
    await page.goto("/faturas/nova");

    await page.waitForURL("**/acesso-negado");
  });

  test("financeiro abre documentos mas não as configurações", async ({ page }) => {
    await loginAs(page, "financeiro");

    await page.goto("/faturas");
    await aguardarPermissoes(page, "financeiro");
    await expect(
      page.getByRole("heading", { name: "Faturas & Documentos" }).first()
    ).toBeVisible();

    await page.goto("/configuracoes");
    await page.waitForURL("**/acesso-negado");
    await expect(page.getByText("Dados Cadastrais")).toHaveCount(0);
  });

  test("consulta vê documentos mas sem botões de escrita nas faturas", async ({
    page,
  }) => {
    await loginAs(page, "consulta");
    await page.goto("/faturas");
    await aguardarPermissoes(page, "consulta");

    await expect(page.getByRole("button", { name: "Novo Documento" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Ações da fatura" })).toHaveCount(0);
  });

  test("financeiro cria clientes mas não vê a ação de remover", async ({ page }) => {
    await loginAs(page, "financeiro");
    await page.goto("/clientes");
    await aguardarPermissoes(page, "financeiro");

    await expect(page.getByRole("button", { name: "Novo Cliente" })).toBeVisible();
    await page.getByRole("button", { name: "Ações do cliente" }).first().click();

    await expect(page.getByText("Editar", { exact: true })).toBeVisible();
    await expect(page.getByText("Remover", { exact: true })).toHaveCount(0);
  });

  test("financeiro consulta artigos mas não vê ações de gestão", async ({ page }) => {
    await loginAs(page, "financeiro");
    await page.goto("/artigos");
    await aguardarPermissoes(page, "financeiro");

    await expect(page.getByRole("heading", { name: "Artigos & Serviços" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Novo Artigo" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Ações do artigo" })).toHaveCount(0);
  });

  test("comercial cria clientes mas não despesas", async ({ request }) => {
    expect((await criarCliente(request, "comercial")).status()).toBe(201);
    expect((await criarDespesa(request, "comercial")).status()).toBe(403);
  });

  test("financeiro cria despesas mas não artigos nem utilizadores", async ({
    request,
  }) => {
    expect((await criarDespesa(request, "financeiro")).status()).toBe(201);

    const artigo = await request.post("/api/products", {
      headers: roleHeaders("financeiro"),
      data: {
        descricao: "Artigo sem permissão",
        tipo: "Produto",
        preco: 1000,
        taxaIVA: "14",
        categoria: "Geral",
        unidadeMedida: "UN",
        stock: 1,
        stockMinimo: 0,
        ativo: true,
      },
    });
    expect(artigo.status()).toBe(403);

    const utilizadores = await request.get("/api/utilizadores", {
      headers: roleHeaders("financeiro"),
    });
    expect(utilizadores.status()).toBe(403);
  });

  test("sem-acesso é recusado em todas as APIs de dados", async ({ request }) => {
    for (const url of ["/api/clients", "/api/invoices", "/api/expenses", "/api/products"]) {
      const response = await request.get(url, {
        headers: roleHeaders("sem-acesso"),
      });
      expect(response.status(), url).toBe(403);
    }
  });

  test("consulta é encaminhado de configurações para acesso negado", async ({ page }) => {
    await loginAs(page, "consulta");
    await page.goto("/configuracoes");

    await page.waitForURL("**/acesso-negado");
    await expect(
      page.getByText("Dados Cadastrais").filter({ visible: true })
    ).toHaveCount(0);
  });
});
