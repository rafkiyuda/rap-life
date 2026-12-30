"use client";

import { useActionState } from "react";
import { sendLoginEmail, verifyLoginCode, type LoginState } from "./actions";

export function LoginForm() {
  const [emailState, sendAction, sending] = useActionState<LoginState, FormData>(sendLoginEmail, {
    step: "email",
  });
  const [codeState, verifyAction, verifying] = useActionState<LoginState, FormData>(
    verifyLoginCode,
    { step: "code" },
  );

  if (emailState.step === "code") {
    return (
      <form action={verifyAction} className="space-y-3">
        <p className="text-sm text-neutral-600">{emailState.message}</p>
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
          {verifying ? "Ngecek..." : "Masuk"}
        </button>
      </form>
    );
  }

  return (
    <form action={sendAction} className="space-y-3">
      <input
        name="email"
        type="email"
        autoComplete="email"
        placeholder="email kamu"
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
