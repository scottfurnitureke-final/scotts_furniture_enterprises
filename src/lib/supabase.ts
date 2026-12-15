import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_KEY } from './config';

let client: ReturnType<typeof createClient> | null = null;

export function getSupabase() {
  if (!client) {
    client = createClient(SUPABASE_URL!, SUPABASE_KEY!);
  }
  return client;
}

// Kept for convenience in components that assume a configured env.
export const supabase = new Proxy({} as SupabaseClient, {
  get(_t, prop) {
    const s = getSupabase();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (s as any)[prop];
  },
});
