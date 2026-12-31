import { createClient } from "@supabase/supabase-js";

/**
 * Client Supabase pakai service role key. Cuma dipakai di server buat login PIN
 * (bikin token login sekali pakai) dan nyatet percobaan PIN. Jangan pernah dipakai di browser.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Login PIN aktif kalau tiga env ini diisi. */
export function pinLoginEnabled() {
  return Boolean(process.env.APP_PIN && process.env.ALLOWED_EMAIL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
