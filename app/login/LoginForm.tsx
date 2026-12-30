"use client";

import { useActionState, useState } from "react";
import { sendLoginEmail, verifyLoginCode, type LoginState } from "./actions";

export function LoginForm({ linkError = false }: { linkError?: boolean }) {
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
    <form action={(fd) => { setRestart(false); return sendAction(fd); }} className="space-y-3">
      {linkError && !emailState.error && (
        <p className="rounded-2xl bg-black px-3 py-2 text-sm font-semibold text-white">
          Link login-nya nggak valid atau udah kepakai. Minta link baru ya.
        </p>
      )}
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
  );
}
