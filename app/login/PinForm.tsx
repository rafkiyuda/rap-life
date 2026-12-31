"use client";

import { useActionState } from "react";
import { loginWithPin, type PinState } from "./actions";

export function PinForm() {
  const [state, action, pending] = useActionState<PinState, FormData>(loginWithPin, {});
  return (
    <form action={action} className="space-y-3">
      <div className="space-y-1">
        <p className="text-lg font-black">Masukin PIN</p>
        <p className="text-sm text-neutral-600">Cukup sekali. Setelah itu HP ini bakal inget kamu.</p>
      </div>
      <input
        name="pin"
        type="password"
        inputMode="numeric"
        autoComplete="current-password"
        placeholder="••••••"
        className="field text-center text-2xl tracking-[0.4em]"
        required
        autoFocus
      />
      {state.error && <p className="text-sm font-semibold">{state.error}</p>}
      <button className="btn w-full" disabled={pending}>
        {pending ? "Ngecek..." : "Masuk"}
      </button>
    </form>
  );
}
