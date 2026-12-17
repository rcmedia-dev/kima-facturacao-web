-- 009_artigos_desconto_retencao.sql
-- Campos de desconto, retenção na fonte e motivo de isenção/exclusão
-- para artigos e linhas de documento (AGT — Art. 10º f, DP 71/25).
-- Executar no Supabase SQL Editor.

BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'kima_facturas') THEN
    SET search_path TO kima_facturas, public;
  ELSIF EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'kima_faturas') THEN
    SET search_path TO kima_faturas, public;
  END IF;
END $$;

ALTER TABLE artigos
  ADD COLUMN IF NOT EXISTS desconto NUMERIC(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS retencao NUMERIC(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS motivo_isencao TEXT;

ALTER TABLE documento_linhas
  ADD COLUMN IF NOT EXISTS desconto NUMERIC(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS retencao NUMERIC(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS motivo_isencao TEXT;

ALTER TABLE documentos
  ADD COLUMN IF NOT EXISTS total_retencao NUMERIC(15,2) DEFAULT 0;

COMMIT;
