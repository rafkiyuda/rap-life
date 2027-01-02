import { STATUSES } from "@/lib/konten";
import type { ContentStatus } from "@/lib/types";

export function StatusPill({ status, dark = false }: { status: ContentStatus; dark?: boolean }) {
  const s = STATUSES.find((x) => x.value === status) ?? STATUSES[1];
  const done = status === "tayang";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border-2 px-2 py-0.5 text-[11px] font-black ${
        done ? "border-black bg-black text-white" : dark ? "border-white text-white" : "border-black bg-white"
      }`}
    >
      <span aria-hidden>{s.emoji}</span>
      {s.label}
    </span>
  );
}
