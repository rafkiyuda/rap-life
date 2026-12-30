"use client";

import { useOptimistic, startTransition } from "react";

export function CheckItem({
  label,
  sub,
  checked,
  action,
  dark = false,
}: {
  /** true kalau dipasang di kartu gelap (card-dark), biar teks dan garisnya tetap kebaca. */
  dark?: boolean;
  label: string;
  sub?: string | null;
  checked: boolean;
  action: () => Promise<void>;
}) {
  const [on, setOn] = useOptimistic(checked);

  return (
    <button
      type="button"
      onClick={() =>
        startTransition(async () => {
          setOn(!on);
          await action();
        })
      }
      className={`group flex w-full items-center gap-3 rounded-2xl border-2 border-black px-3 py-2.5 text-left transition active:translate-y-0.5 ${
        on
          ? dark
            ? "border-neutral-600 bg-neutral-800 text-white"
            : "bg-black text-white"
          : "bg-white text-black hover:bg-neutral-100"
      }`}
      aria-pressed={on}
    >
      <span
        className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2 ${
          on ? "border-white bg-white text-black" : "border-black"
        }`}
      >
        {on && (
          <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden>
            <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block font-semibold ${on ? "line-through decoration-2" : ""}`}>{label}</span>
        {sub && <span className={`block text-xs ${on ? "text-neutral-300" : "text-neutral-500"}`}>{sub}</span>}
      </span>
    </button>
  );
}
