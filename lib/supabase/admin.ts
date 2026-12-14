import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseSecretKey, supabaseUrl } from "./env";

export {
  isAuthConfigured,
  isSupabaseConfigured,
  supabasePublishableKey,
  supabaseSecretKey,
  supabaseUrl,
} from "./env";

let cached: SupabaseClient | null = null;

/**
 * Elevated client for server-only store access (bypasses RLS).
 * Do not import this into client components.
 */
export function getSupabaseAdmin(): SupabaseClient {
  const url = supabaseUrl();
  const key = supabaseSecretKey();
  if (!url || !key) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (or legacy SUPABASE_SERVICE_ROLE_KEY).",
    );
  }
  if (!cached) {
    cached = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cached;
}

export function resetSupabaseAdmin() {
  cached = null;
}
