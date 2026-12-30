"use client";

import { useActionState, useState } from "react";
import { sendLoginEmail, signInWithGoogle, verifyLoginCode, type LoginState } from "./actions";

const ERRORS: Record<string, string> = {
  link: "Link login-nya nggak valid atau udah kepakai. Minta link baru ya.",
  google: "Login Google gagal. Coba lagi, atau pakai link email.",
  email: "Akun itu nggak terdaftar di rap-life. Pakai email kamu yang biasa.",
};

export function LoginForm({ error }: { error?: string }) {
  const [emailState, sendAction, sending] = useActionState<LoginState, FormData>(sendLoginEmail, {
    step: "email",
  });
  const [codeState, verifyAction, verifying] = useActionState<LoginState, FormData>(
    verifyLoginCode,
    { step: "code" },
  );
  const [restart, setRestart] = useState(false);

  if (emailState.step === "code" && !restart) {
    return (
      <div className="space-y-4">
        <div className="space-y-1">
          <p className="text-lg font-black">Cek email kamu</p>
          <p className="text-sm text-neutral-600">
            Link login udah dikirim ke <b>{emailState.email}</b>. Klik link di email itu, nanti kamu
            langsung masuk. Buka link-nya di browser yang sama dengan yang dipakai buat minta link ini.
          </p>
          <p className="rounded-2xl bg-neutral-100 px-3 py-2 text-xs text-neutral-600">
            Di HP Android: di aplikasi Gmail, tekan lama link-nya lalu pilih buka di Chrome. Kalau dibuka di
            browser bawaan Gmail, kamu masuk di situ, dan link-nya nggak bisa dipakai lagi di Chrome.
          </p>
        </div>

        <details className="rounded-2xl bg-neutral-100 p-3" open={!!codeState.error}>
          <summary className="cursor-pointer text-sm font-bold">Email-nya ada kode 6 digit?</summary>
          <form action={verifyAction} className="mt-3 space-y-2">
            <input type="hidden" name="email" value={emailState.email} />
            <input
              name="token"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              className="field text-center text-2xl tracking-[0.4em]"
            />
            {codeState.error && <p className="text-sm font-semibold">{codeState.error}</p>}
            <button className="btn w-full" disabled={verifying}>
              {verifying ? "Ngecek..." : "Masuk pakai kode"}
            </button>
          </form>
        </details>

        <button type="button" onClick={() => setRestart(true)} className="btn-ghost w-full py-2.5">
          Kirim ulang / ganti email
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && ERRORS[error] && !emailState.error && (
        <p className="rounded-2xl bg-black px-3 py-2 text-sm font-semibold text-white">{ERRORS[error]}</p>
      )}
      <form action={signInWithGoogle}>
        <button className="btn-ghost w-full gap-2 py-3 text-sm">
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
            <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.1 14.7 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-1.7H12z" />
          </svg>
          Masuk dengan Google
        </button>
      </form>
      <div className="flex items-center gap-2 text-xs font-bold text-neutral-400">
        <span className="h-0.5 flex-1 bg-neutral-200" /> atau pakai link email <span className="h-0.5 flex-1 bg-neutral-200" />
      </div>
      <form action={(fd) => { setRestart(false); return sendAction(fd); }} className="space-y-3">
        <input
          name="email"
          type="email"
          autoComplete="email"
          placeholder="email kamu"
          defaultValue={emailState.email}
          className="field"
          required
        />
        {emailState.error && <p className="text-sm font-semibold">{emailState.error}</p>}
        <button className="btn w-full" disabled={sending}>
          {sending ? "Ngirim..." : "Kirim link login"}
        </button>
      </form>
    </div>
  );
}
