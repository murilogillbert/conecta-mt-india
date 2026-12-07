import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';
import { env } from './env';

// Client público: usa só a anon key. O que cada papel pode ver é decidido pelo RLS no banco.
export const supabase = createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
