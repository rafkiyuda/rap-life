import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const supabase = await createClient();

  let ok = false;
  let reason = url.searchParams.get("error") ? "google" : "link";
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  }

  // ALLOWED_EMAIL juga berlaku buat login Google: akun lain langsung dikeluarin lagi.
  const allowed = process.env.ALLOWED_EMAIL?.trim().toLowerCase();
  if (ok && allowed) {
    const { data } = await supabase.auth.getUser();
    if (data.user?.email?.toLowerCase() !== allowed) {
      await supabase.auth.signOut();
      ok = false;
      reason = "email";
    }
  }

  const dest = url.clone();
  dest.search = ok ? "" : `?error=${reason}`;
  dest.pathname = ok ? "/" : "/login";
  return NextResponse.redirect(dest);
}
