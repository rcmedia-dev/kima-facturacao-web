-- 010_codigos_convite.sql
-- Permite aceitar convites através de um código curto (KIMA-XXXX-XXXX),
-- mantendo os links de convite existentes compatíveis.

BEGIN;

ALTER TABLE kima_facturas.employee_invitations
  ADD COLUMN IF NOT EXISTS code_hash TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS employee_invitations_code_hash_idx
  ON kima_facturas.employee_invitations (code_hash)
  WHERE code_hash IS NOT NULL;

DROP FUNCTION IF EXISTS kima_facturas.create_employee_invitation(
  UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, UUID, TEXT[]
);

CREATE OR REPLACE FUNCTION kima_facturas.create_employee_invitation(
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
    FROM kima_facturas.employees e
    WHERE e.company_id = p_company_id
      AND lower(e.email) = lower(p_email)
      AND e.status = 'ativo'
  ) THEN
    RAISE EXCEPTION 'employee_already_exists' USING ERRCODE = '23505';
  END IF;

  UPDATE kima_facturas.employee_invitations
  SET revoked_at = now()
  WHERE company_id = p_company_id
    AND lower(email) = lower(p_email)
    AND accepted_at IS NULL
    AND revoked_at IS NULL;

  INSERT INTO kima_facturas.employee_invitations (
    company_id, email, full_name, token_hash, code_hash, invited_by, expires_at
  ) VALUES (
    p_company_id, lower(p_email), p_full_name, p_token_hash, p_code_hash,
    p_invited_by, p_expires_at
  )
  RETURNING id INTO v_invitation_id;

  FOREACH v_permission_code IN ARRAY coalesce(p_permission_codes, ARRAY[]::TEXT[])
  LOOP
    INSERT INTO kima_facturas.employee_invitation_permissions (
      invitation_id, permission_code
    ) VALUES (v_invitation_id, v_permission_code);
  END LOOP;

  RETURN v_invitation_id;
END;
$$;

REVOKE ALL ON FUNCTION kima_facturas.create_employee_invitation(
  UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, UUID, TEXT[], TEXT
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION kima_facturas.create_employee_invitation(
  UUID, TEXT, TEXT, TEXT, TIMESTAMPTZ, UUID, TEXT[], TEXT
) TO service_role;

COMMIT;
