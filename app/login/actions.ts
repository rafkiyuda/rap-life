"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { timingSafeEqual, createHash } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, pinLoginEnabled } from "@/lib/supabase/admin";

export type LoginState = { step: "email" | "code"; email?: string; message?: string; error?: string };

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

export async function sendLoginEmail(_: LoginState, fd: FormData): Promise<LoginState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!email) return { step: "email", error: "Isi email dulu ya." };

  const allowed = process.env.ALLOWED_EMAIL?.trim().toLowerCase();
  if (allowed && email !== allowed) return { step: "email", error: "Email ini nggak terdaftar." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${await origin()}/auth/callback` },
  });
  if (error) return { step: "email", error: error.message };
  return {
    step: "code",
    email,
    message: "Cek email kamu. Klik link-nya, atau masukin kode 6 digit di bawah.",
  };
}

export async function verifyLoginCode(_: LoginState, fd: FormData): Promise<LoginState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const token = String(fd.get("token") ?? "").replace(/\s/g, "");
  if (!email || !token) return { step: "code", email, error: "Kodenya belum diisi." };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) return { step: "code", email, error: "Kodenya salah atau udah kedaluwarsa." };
  redirect("/");
}

export type PinState = { error?: string };

const MAX_FAILS = 5;
const WINDOW_MIN = 15;

function samePin(a: string, b: string) {
  // Bandingin hash-nya biar panjangnya sama dan waktunya nggak bocorin isi PIN.
  const h = (x: string) => createHash("sha256").update(x).digest();
  return timingSafeEqual(h(a), h(b));
}

/**
 * Login pakai PIN. Kalau PIN-nya cocok, server bikin token login sekali pakai buat ALLOWED_EMAIL
 * lewat service role, terus langsung dipakai. Hasilnya sesi Supabase biasa (RLS tetap jalan),
 * disimpan di cookie yang awet sampai 400 hari.
 */
export async function loginWithPin(_: PinState, fd: FormData): Promise<PinState> {
  if (!pinLoginEnabled()) return { error: "Login PIN belum diatur." };
  const admin = createAdminClient()!;
  const pin = String(fd.get("pin") ?? "").trim();
  if (!pin) return { error: "Isi PIN dulu ya." };

  const since = new Date(Date.now() - WINDOW_MIN * 60_000).toISOString();
  const { count, error: countError } = await admin
    .from("login_attempts")
    .select("id", { count: "exact", head: true })
    .eq("ok", false)
    .gte("at", since);
  if (countError) return { error: "Tabel login_attempts belum ada. Jalanin migration-nya dulu." };
  if ((count ?? 0) >= MAX_FAILS) return { error: `Kebanyakan salah. Coba lagi ${WINDOW_MIN} menit lagi.` };

  if (!samePin(pin, process.env.APP_PIN!)) {
    await admin.from("login_attempts").insert({ ok: false });
    await new Promise((r) => setTimeout(r, 800));
    return { error: "PIN-nya salah." };
  }
  await admin.from("login_attempts").insert({ ok: true });

  const email = process.env.ALLOWED_EMAIL!.trim().toLowerCase();
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = data?.properties?.hashed_token;
  if (error || !tokenHash) return { error: "Gagal bikin sesi login. Cek ALLOWED_EMAIL dan service role key." };

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" });
  if (verifyError) return { error: "Gagal masuk. Coba lagi." };
  redirect("/");
}
