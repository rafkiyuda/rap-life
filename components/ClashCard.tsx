import Link from "next/link";
import type { ClashDetail } from "@/lib/lomba";

/** Penjelasan satu tanggal bentrok: tahapan apa aja yang ketemu, dan artinya buat kamu. */
export function ClashCard({
  detail,
  title,
  href,
  dark = false,
}: {
  detail: ClashDetail;
  title?: string;
  href?: string;
  dark?: boolean;
}) {
  const muted = dark ? "text-neutral-300" : "text-neutral-500";
  const chip = dark ? "bg-white text-black" : "bg-black text-white";
  return (
    <div className={`min-w-0 space-y-2 rounded-2xl px-3 py-3 ${dark ? "bg-black text-white" : "border-2 border-black"}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-black">{title ?? `Bentrok: ${detail.comps.join(" + ")}`}</span>
        {href && (
          <Link href={href} className={`shrink-0 text-xs font-bold underline ${muted}`}>
            lihat hari
          </Link>
        )}
      </div>
      <ul className="space-y-1">
        {detail.items.map((i, n) => (
          <li key={`${i.short}-${i.label}-${n}`} className="flex items-start gap-2 text-sm">
            <span className={`mt-0.5 shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-black ${chip}`}>{i.short}</span>
            <span className="min-w-0 flex-1">
              <span className="font-semibold">{i.label}</span>
              <span className={`text-xs ${muted}`}>
                {" "}
                · {i.kindLabel}
                {i.edge && i.range ? ` · ${i.edge} (${i.range})` : ""}
                {i.note ? ` · ${i.note}` : ""}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {detail.ongoing.length > 0 && (
        <p className={`text-xs ${muted}`}>
          Lagi jalan juga: {detail.ongoing.map((o) => `${o.short} ${o.label}${o.range ? ` (${o.range})` : ""}`).join(", ")}.
        </p>
      )}
      <p className={`text-xs font-semibold ${dark ? "text-white" : "text-neutral-700"}`}>{detail.reason}</p>
    </div>
  );
}
