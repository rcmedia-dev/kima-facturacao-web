import { createClient } from '@supabase/supabase-js';
import { USE_MOCK_DB } from '@/lib/mock-mode';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const useMock = USE_MOCK_DB;

function createSupabaseClient() {
  if (useMock) {
    const { createMockClient } = require('../db/mocks/mock-client');
    return createMockClient(supabaseUrl, supabaseAnonKey) as any;
  }
  return createClient(supabaseUrl, supabaseAnonKey);
}

export const supabase = createSupabaseClient();
