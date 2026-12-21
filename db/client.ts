import { createClient } from '@supabase/supabase-js';

/**
 * Cliente de servidor (API routes). Usa a service role key para operações
 * server-side sobre o schema `public` do projeto Supabase dedicado
 * (migrations/011_supabase_unico_public.sql). O isolamento multiempresa é
 * garantido nas queries (company_id) e nas políticas RLS do banco.
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export const db = createClient(supabaseUrl, supabaseServiceKey);

export type Database = typeof db;
