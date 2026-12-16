import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_KEY } from './config';

let client: ReturnType<typeof createClient> | null = null;

export function getSupabase() {
  if (!client) {
    client = createClient(SUPABASE_URL!, SUPABASE_KEY!, {
      auth: {
        // Persist sessions in this browser's local storage so a sign-in works
        // identically in any browser or incognito window (default behavior,
        // made explicit here) and survives reloads.
        storageKey: 'sf-admin-auth',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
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
