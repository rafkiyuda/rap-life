/** Baris checklist versi intip: mirip CheckItem tapi nggak bisa dicentang. */
export function PreviewItem({ label, sub }: { label: string; sub?: string | null }) {
  return (
    <div className="flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-neutral-400 bg-white px-3 py-2.5 text-left text-black">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2 border-dashed border-neutral-400 text-neutral-400">
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
          <circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8 5v3.2l2 1.3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        {sub && <span className="block text-xs text-neutral-500">{sub}</span>}
      </span>
    </div>
  );
}
