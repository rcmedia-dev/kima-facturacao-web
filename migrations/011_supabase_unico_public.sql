-- 011_supabase_unico_public.sql
-- Kima Facturas standalone: consolida migrations 001-010 (schema kima_facturas
-- do projeto partilhado/hub) num único projeto Supabase dedicado, schema public.
-- Aplicar via Management API:
--   POST https://api.supabase.com/v1/projects/<ref>/database/query
--   { "query": "<conteúdo deste ficheiro>" }
-- Modelo de acesso: a app só acede aos dados no servidor com a service_role
-- (auth via Supabase Auth); por isso RLS fica ligado em todas as tabelas,
-- sem grants para anon/authenticated e sem policies públicas.

BEGIN;

-- ─── Hub mínimo (companies/memberships/modules) ─────────────────────────────
CREATE TABLE IF NOT EXISTS public.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  nif TEXT UNIQUE,
  company_code TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'ativo',
  owner_id UUID,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  role TEXT,
  status TEXT NOT NULL DEFAULT 'ativo',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, company_id)
);

CREATE TABLE IF NOT EXISTS public.company_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  module_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ativo',
  plan TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, module_key)
);

CREATE TABLE IF NOT EXISTS public.subscription_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES public.companies(id) ON DELETE SET NULL,
  email TEXT,
  nif TEXT,
  status TEXT NOT NULL DEFAULT 'pendente',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── Domínio Kima Facturas ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.company_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL UNIQUE REFERENCES public.companies(id) ON DELETE CASCADE,
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.clientes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  tipo TEXT,
  nif TEXT,
  morada TEXT,
  telefone TEXT,
  email TEXT,
  responsavel TEXT,
  inscricao_social TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS clientes_company_idx ON public.clientes (company_id);

CREATE TABLE IF NOT EXISTS public.fornecedores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  nif TEXT,
  morada TEXT,
  telefone TEXT,
  email TEXT,
  bancaria TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS fornecedores_company_idx ON public.fornecedores (company_id);

CREATE TABLE IF NOT EXISTS public.artigos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  codigo TEXT,
  descricao TEXT NOT NULL,
  categoria TEXT,
  tipo TEXT,
  unidade_medida TEXT,
  preco NUMERIC(15,2) NOT NULL DEFAULT 0,
  taxa_iva NUMERIC(5,2) NOT NULL DEFAULT 0,
  stock NUMERIC(15,2) NOT NULL DEFAULT 0,
  stock_minimo NUMERIC(15,2) NOT NULL DEFAULT 0,
  fornecedor_id UUID REFERENCES public.fornecedores(id) ON DELETE SET NULL,
  ativo BOOLEAN NOT NULL DEFAULT true,
  desconto NUMERIC(5,2) NOT NULL DEFAULT 0,
  retencao NUMERIC(5,2) NOT NULL DEFAULT 0,
  motivo_isencao TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS artigos_company_idx ON public.artigos (company_id);

CREATE TABLE IF NOT EXISTS public.series_numeracao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  serie TEXT NOT NULL,
  tipo_documento TEXT NOT NULL
    CHECK (tipo_documento IN ('Fatura','FaturaRecibo','NotaCredito','NotaDebito','Orcamento','Recibo')),
  proximo_numero INT NOT NULL DEFAULT 1,
  ultimo_numero_utilizado INT NOT NULL DEFAULT 0,
  ano INT NOT NULL,
  predefinida BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, serie, tipo_documento, ano)
);

CREATE TABLE IF NOT EXISTS public.documentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL
    CHECK (tipo IN ('Fatura','FaturaRecibo','NotaCredito','NotaDebito','Orcamento','Recibo')),
  serie TEXT NOT NULL,
  numero INT NOT NULL,
  numero_completo TEXT,
  cliente_id UUID REFERENCES public.clientes(id) ON DELETE SET NULL,
  fornecedor_id UUID REFERENCES public.fornecedores(id) ON DELETE SET NULL,
  data_emissao TIMESTAMPTZ,
  data_vencimento TIMESTAMPTZ,
  forma_pagamento TEXT,
  status TEXT,
  observacoes TEXT,
  subtotal NUMERIC(15,2) NOT NULL DEFAULT 0,
  total_iva NUMERIC(15,2) NOT NULL DEFAULT 0,
  total_retencao NUMERIC(15,2) NOT NULL DEFAULT 0,
  total NUMERIC(15,2) NOT NULL DEFAULT 0,
  data_pagamento TIMESTAMPTZ,
  documento_referenciado TEXT,
  motivo TEXT,
  hash TEXT,
  hash_anterior TEXT,
  assinatura_jws TEXT,
  qr_payload TEXT,
  assinado_por TEXT,
  cert_agt_numero TEXT,
  motivo_isencao_iva TEXT,
  data_operacao TIMESTAMPTZ,
  transporte_viatura TEXT,
  transporte_matricula TEXT,
  transporte_motorista TEXT,
  status_agt TEXT,
  erro_agt TEXT,
  tentativas_agt INT NOT NULL DEFAULT 0,
  data_transmissao_agt TIMESTAMPTZ,
  data_ultima_tentativa_agt TIMESTAMPTZ,
  created_by UUID,
  updated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, tipo, serie, numero)
);
CREATE INDEX IF NOT EXISTS idx_documentos_cadeia_hash
  ON public.documentos (company_id, tipo, serie, numero);
CREATE INDEX IF NOT EXISTS idx_documentos_status_agt
  ON public.documentos (company_id, status_agt);

CREATE TABLE IF NOT EXISTS public.documento_linhas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  documento_id UUID NOT NULL REFERENCES public.documentos(id) ON DELETE CASCADE,
  artigo_id UUID REFERENCES public.artigos(id) ON DELETE SET NULL,
  descricao TEXT NOT NULL,
  quantidade NUMERIC(15,3) NOT NULL DEFAULT 0,
  preco NUMERIC(15,2) NOT NULL DEFAULT 0,
  taxa_iva NUMERIC(5,2) NOT NULL DEFAULT 0,
  unidade_medida TEXT,
  total NUMERIC(15,2) NOT NULL DEFAULT 0,
  desconto NUMERIC(5,2) NOT NULL DEFAULT 0,
  retencao NUMERIC(5,2) NOT NULL DEFAULT 0,
  motivo_isencao TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS documento_linhas_documento_idx
  ON public.documento_linhas (documento_id);

CREATE TABLE IF NOT EXISTS public.despesas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  descricao TEXT NOT NULL,
  fornecedor_id UUID REFERENCES public.fornecedores(id) ON DELETE SET NULL,
  categoria TEXT,
  valor NUMERIC(15,2) NOT NULL DEFAULT 0,
  taxa_iva NUMERIC(5,2) NOT NULL DEFAULT 0,
  total NUMERIC(15,2) NOT NULL DEFAULT 0,
  data TIMESTAMPTZ,
  forma_pagamento TEXT,
  estado TEXT,
  observacoes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS despesas_company_idx ON public.despesas (company_id);

CREATE TABLE IF NOT EXISTS public.movimentos_stock (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  artigo_id UUID REFERENCES public.artigos(id) ON DELETE CASCADE,
  tipo TEXT,
  quantidade NUMERIC(15,3) NOT NULL DEFAULT 0,
  referencia TEXT,
  observacoes TEXT,
  data TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.logs_auditoria (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id UUID,
  acao TEXT,
  entidade TEXT,
  entidade_id UUID,
  alteracoes_anteriores JSONB,
  alteracoes_novas JSONB,
  endereco TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS logs_auditoria_company_idx
  ON public.logs_auditoria (company_id, created_at DESC);

-- ─── AGT (001 + 002) ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.chaves_assinatura_agt (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL UNIQUE REFERENCES public.companies(id) ON DELETE CASCADE,
  private_key_pem TEXT NOT NULL,
  public_key_pem TEXT NOT NULL,
  alg TEXT NOT NULL DEFAULT 'RS256',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.fila_envio_agt (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  documento_id UUID NOT NULL UNIQUE REFERENCES public.documentos(id) ON DELETE CASCADE,
  estado TEXT NOT NULL DEFAULT 'Pendente',
  tentativas INT NOT NULL DEFAULT 0,
  max_tentativas INT NOT NULL DEFAULT 5,
  proxima_tentativa TIMESTAMPTZ NOT NULL DEFAULT now(),
  ultimo_erro TEXT,
  processado_em TIMESTAMPTZ,
  fim_de_linha BOOLEAN NOT NULL DEFAULT false,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_fila_envio_agt_estado
  ON public.fila_envio_agt (company_id, estado, proxima_tentativa);

CREATE TABLE IF NOT EXISTS public.credenciais_agt (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL UNIQUE REFERENCES public.companies(id) ON DELETE CASCADE,
  ambiente TEXT NOT NULL DEFAULT 'sandbox',
  client_id TEXT,
  base_url_api TEXT,
  ativa BOOLEAN NOT NULL DEFAULT true,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── Auth próprio do módulo (006 + 007 + 008 + 010, adaptado) ───────────────
CREATE TABLE IF NOT EXISTS public.permissions (
  code TEXT PRIMARY KEY,
  description TEXT NOT NULL
);

INSERT INTO public.permissions (code, description) VALUES
  ('dashboard.view', 'Ver dashboard'),
  ('invoices.view', 'Ver facturas'),
  ('invoices.create', 'Criar facturas'),
  ('invoices.update', 'Editar facturas'),
  ('invoices.delete', 'Apagar facturas'),
  ('customers.view', 'Ver clientes'),
  ('customers.manage', 'Criar/editar clientes'),
  ('customers.delete', 'Apagar clientes'),
  ('suppliers.view', 'Ver fornecedores'),
  ('suppliers.manage', 'Gerir fornecedores'),
  ('articles.view', 'Ver artigos'),
  ('articles.manage', 'Gerir artigos'),
  ('expenses.view', 'Ver despesas'),
  ('expenses.manage', 'Gerir despesas'),
  ('reports.view', 'Ver relatórios'),
  ('settings.manage', 'Gerir configurações'),
  ('agt.manage', 'Gerir AGT'),
  ('users.manage', 'Gerir utilizadores')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  auth_source TEXT NOT NULL DEFAULT 'faturas'
    CHECK (auth_source IN ('hub', 'faturas')),
  email TEXT NOT NULL,
  full_name TEXT,
  status TEXT NOT NULL DEFAULT 'ativo'
    CHECK (status IN ('ativo', 'inativo')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, user_id, auth_source)
);
CREATE INDEX IF NOT EXISTS employees_user_id_idx ON public.employees (user_id);
CREATE INDEX IF NOT EXISTS employees_auth_source_user_id_idx
  ON public.employees (auth_source, user_id);

CREATE TABLE IF NOT EXISTS public.employee_permissions (
  company_id UUID NOT NULL,
  user_id UUID NOT NULL,
  auth_source TEXT NOT NULL DEFAULT 'faturas'
    CHECK (auth_source IN ('hub', 'faturas')),
  permission_code TEXT NOT NULL
    REFERENCES public.permissions(code) ON DELETE CASCADE,
  PRIMARY KEY (company_id, user_id, auth_source, permission_code),
  FOREIGN KEY (company_id, user_id, auth_source)
    REFERENCES public.employees(company_id, user_id, auth_source) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.employee_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  token_hash TEXT NOT NULL UNIQUE,
  code_hash TEXT,
  invited_by UUID NOT NULL REFERENCES auth.users(id),
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ,
  accepted_by UUID REFERENCES auth.users(id),
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS employee_invitations_pending_email_idx
  ON public.employee_invitations (company_id, lower(email))
  WHERE accepted_at IS NULL AND revoked_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS employee_invitations_code_hash_idx
  ON public.employee_invitations (code_hash)
  WHERE code_hash IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.employee_invitation_permissions (
  invitation_id UUID NOT NULL
    REFERENCES public.employee_invitations(id) ON DELETE CASCADE,
  permission_code TEXT NOT NULL
    REFERENCES public.permissions(code) ON DELETE CASCADE,
  PRIMARY KEY (invitation_id, permission_code)
);

-- ─── Triggers ────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_atualizado_em()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['companies','company_settings','clientes','fornecedores','artigos','series_numeracao','documentos','despesas','employees']
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_set_atualizado_em ON public.%I', t);
    EXECUTE format(
      'CREATE TRIGGER trg_set_atualizado_em BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_atualizado_em()', t);
  END LOOP;
END;
$$;

-- Imutabilidade (001): hash definitivo; totais de emitidos não mudam.
CREATE OR REPLACE FUNCTION public.impedir_alteracao_documento_emitido()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.hash IS NOT NULL AND NEW.hash IS DISTINCT FROM OLD.hash THEN
    RAISE EXCEPTION 'Imutabilidade (R13): o hash de um documento emitido não pode ser alterado';
  END IF;

  IF OLD.status NOT IN ('Rascunho', 'Cancelado')
     AND NEW.status NOT IN ('Rascunho')
     AND (
       NEW.subtotal  IS DISTINCT FROM OLD.subtotal  OR
       NEW.total_iva IS DISTINCT FROM OLD.total_iva OR
       NEW.total     IS DISTINCT FROM OLD.total
     ) THEN
    RAISE EXCEPTION 'Imutabilidade (R13): valores de um documento emitido não podem ser alterados';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_imutabilidade_documento ON public.documentos;
CREATE TRIGGER trg_imutabilidade_documento
  BEFORE UPDATE ON public.documentos
  FOR EACH ROW EXECUTE FUNCTION public.impedir_alteracao_documento_emitido();

-- Enfileira documentos fiscalmente relevantes na fila AGT (002).
CREATE OR REPLACE FUNCTION public.enfileirar_documento_agt()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status <> 'Rascunho'
     AND NEW.tipo IN ('Fatura','FaturaRecibo','NotaCredito','NotaDebito','Orcamento','Recibo') THEN
    INSERT INTO public.fila_envio_agt (company_id, documento_id)
    VALUES (NEW.company_id, NEW.id)
    ON CONFLICT (documento_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enfileirar_documento_agt ON public.documentos;
CREATE TRIGGER trg_enfileirar_documento_agt
  AFTER INSERT ON public.documentos
  FOR EACH ROW EXECUTE FUNCTION public.enfileirar_documento_agt();

-- ─── RPCs de funcionários/convites (010 + 008 + 007, schema public) ─────────
CREATE OR REPLACE FUNCTION public.create_employee_invitation(
  p_company_id UUID,
  p_email TEXT,
  p_full_name TEXT,
  p_token_hash TEXT,
  p_expires_at TIMESTAMPTZ,
  p_invited_by UUID,
  p_permission_codes TEXT[],
  p_code_hash TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_invitation_id UUID;
  v_permission_code TEXT;
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.employees e
    WHERE e.company_id = p_company_id
      AND lower(e.email) = lower(p_email)
      AND e.status = 'ativo'
  ) THEN
    RAISE EXCEPTION 'employee_already_exists' USING ERRCODE = '23505';
  END IF;

  UPDATE public.employee_invitations
  SET revoked_at = now()
  WHERE company_id = p_company_id
    AND lower(email) = lower(p_email)
    AND accepted_at IS NULL
    AND revoked_at IS NULL;

  INSERT INTO public.employee_invitations (
    company_id, email, full_name, token_hash, code_hash, invited_by, expires_at
  ) VALUES (
    p_company_id, lower(p_email), p_full_name, p_token_hash, p_code_hash,
    p_invited_by, p_expires_at
  )
  RETURNING id INTO v_invitation_id;

  FOREACH v_permission_code IN ARRAY coalesce(p_permission_codes, ARRAY[]::TEXT[])
  LOOP
    INSERT INTO public.employee_invitation_permissions (
      invitation_id, permission_code
    ) VALUES (v_invitation_id, v_permission_code);
  END LOOP;

  RETURN v_invitation_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.accept_employee_invitation(
  p_token_hash TEXT,
  p_user_id UUID,
  p_email TEXT
)
RETURNS TABLE(company_id UUID, employee_id UUID)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
  v_invitation public.employee_invitations%ROWTYPE;
  v_employee_id UUID;
BEGIN
  SELECT i.*
  INTO v_invitation
  FROM public.employee_invitations i
  WHERE i.token_hash = p_token_hash
    AND i.accepted_at IS NULL
    AND i.revoked_at IS NULL
    AND i.expires_at > now()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'invitation_invalid_or_expired' USING ERRCODE = 'P0001';
  END IF;

  IF p_user_id IS NULL
    OR p_email IS NULL
    OR lower(trim(p_email)) <> lower(trim(v_invitation.email))
  THEN
    RAISE EXCEPTION 'invitation_email_mismatch' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.employees (
    company_id, user_id, auth_source, email, full_name, status
  ) VALUES (
    v_invitation.company_id,
    p_user_id,
    'faturas',
    lower(v_invitation.email),
    v_invitation.full_name,
    'ativo'
  )
  ON CONFLICT (company_id, user_id, auth_source) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = coalesce(EXCLUDED.full_name, public.employees.full_name),
        status = 'ativo',
        updated_at = now()
  RETURNING public.employees.id INTO v_employee_id;

  DELETE FROM public.employee_permissions ep
  WHERE ep.company_id = v_invitation.company_id
    AND ep.user_id = p_user_id
    AND ep.auth_source = 'faturas';

  INSERT INTO public.employee_permissions (
    company_id, user_id, auth_source, permission_code
  )
  SELECT v_invitation.company_id, p_user_id, 'faturas', ip.permission_code
  FROM public.employee_invitation_permissions ip
  WHERE ip.invitation_id = v_invitation.id;

  UPDATE public.employee_invitations
  SET accepted_at = now(), accepted_by = p_user_id
  WHERE id = v_invitation.id;

  RETURN QUERY SELECT v_invitation.company_id, v_employee_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_employee_access(
  p_company_id UUID,
  p_user_id UUID,
  p_auth_source TEXT,
  p_status TEXT,
  p_permission_codes TEXT[]
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_permission_code TEXT;
BEGIN
  IF p_auth_source NOT IN ('hub', 'faturas') THEN
    RAISE EXCEPTION 'invalid_auth_source' USING ERRCODE = '22023';
  END IF;

  IF p_status NOT IN ('ativo', 'inativo') THEN
    RAISE EXCEPTION 'invalid_employee_status' USING ERRCODE = '22023';
  END IF;

  UPDATE public.employees
  SET status = p_status, updated_at = now()
  WHERE company_id = p_company_id
    AND user_id = p_user_id
    AND auth_source = p_auth_source;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'employee_not_found' USING ERRCODE = 'P0002';
  END IF;

  DELETE FROM public.employee_permissions ep
  WHERE ep.company_id = p_company_id
    AND ep.user_id = p_user_id
    AND ep.auth_source = p_auth_source;

  FOREACH v_permission_code IN ARRAY coalesce(p_permission_codes, ARRAY[]::TEXT[])
  LOOP
    INSERT INTO public.employee_permissions (
      company_id, user_id, auth_source, permission_code
    ) VALUES (
      p_company_id, p_user_id, p_auth_source, v_permission_code
    );
  END LOOP;
END;
$$;

-- ─── RLS + grants (acesso só via service_role no servidor) ──────────────────
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fornecedores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artigos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.series_numeracao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documento_linhas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.despesas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimentos_stock ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logs_auditoria ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chaves_assinatura_agt ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fila_envio_agt ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credenciais_agt ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_invitation_permissions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.companies,
  public.memberships,
  public.company_modules,
  public.subscription_requests,
  public.company_settings,
  public.clientes,
  public.fornecedores,
  public.artigos,
  public.series_numeracao,
  public.documentos,
  public.documento_linhas,
  public.despesas,
  public.movimentos_stock,
  public.logs_auditoria,
  public.chaves_assinatura_agt,
  public.fila_envio_agt,
  public.credenciais_agt,
  public.permissions,
  public.employees,
  public.employee_permissions,
  public.employee_invitations,
  public.employee_invitation_permissions
FROM PUBLIC, anon, authenticated;

GRANT ALL ON public.companies,
  public.memberships,
  public.company_modules,
  public.subscription_requests,
  public.company_settings,
  public.clientes,
  public.fornecedores,
  public.artigos,
  public.series_numeracao,
  public.documentos,
  public.documento_linhas,
  public.despesas,
  public.movimentos_stock,
  public.logs_auditoria,
  public.chaves_assinatura_agt,
  public.fila_envio_agt,
  public.credenciais_agt,
  public.permissions,
  public.employees,
  public.employee_permissions,
  public.employee_invitations,
  public.employee_invitation_permissions
TO service_role;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- SECURITY DEFINER em public é executável por PUBLIC por omissão: fechar
-- explicitamente. Só a service_role (servidor) chama estas RPCs.
REVOKE ALL ON FUNCTION public.create_employee_invitation(
  UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, UUID, TEXT[], TEXT
) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.accept_employee_invitation(TEXT, UUID, TEXT)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_employee_access(
  UUID, UUID, TEXT, TEXT, TEXT[]
) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_atualizado_em(),
  public.impedir_alteracao_documento_emitido(),
  public.enfileirar_documento_agt()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_employee_invitation(
  UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, UUID, TEXT[], TEXT
) TO service_role;
GRANT EXECUTE ON FUNCTION public.accept_employee_invitation(TEXT, UUID, TEXT)
  TO service_role;
GRANT EXECUTE ON FUNCTION public.update_employee_access(
  UUID, UUID, TEXT, TEXT, TEXT[]
) TO service_role;
GRANT EXECUTE ON FUNCTION public.set_atualizado_em(),
  public.impedir_alteracao_documento_emitido(),
  public.enfileirar_documento_agt()
TO service_role;

COMMIT;

NOTIFY pgrst, 'reload schema';
