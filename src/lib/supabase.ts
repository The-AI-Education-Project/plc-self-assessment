import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UserRole = 'user' | 'plc_admin' | 'aiEDU_admin';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  plc_id: string | null;
  plc_name?: string | null;
  created_at: string;
}
