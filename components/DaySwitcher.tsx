import Link from "next/link";
import { LinkPending } from "./LinkPending";
import { HARI_PENDEK, addDays, daysBetween, prettyDate, relativeDay, weekday } from "@/lib/date";

/** Berapa hari ke depan yang boleh diintip dari tab Hari Ini. */
export const MAX_PREVIEW_DAYS = 14;

/** Link ke tab Hari Ini buat satu tanggal. Hari ini = "/" biar URL-nya tetap bersih. */
export function dayHref(now: string, date: string) {
  return date === now ? "/" : `/?hari=${date}`;
}

const pill = "rounded-full px-3 py-1.5 text-xs font-black transition";
const on = "bg-black text-white";
const off = "text-neutral-500 hover:text-black";

/** Tombol pindah hari di tab Hari Ini: hari ini, besok, dan panah buat lanjut ke hari-hari berikutnya. */
export function DaySwitcher({ now, date }: { now: string; date: string }) {
  const tomorrow = addDays(now, 1);
  const gap = daysBetween(now, date);
  const farther = gap > 1;
  const canNext = gap < MAX_PREVIEW_DAYS;

  return (
    <div className="flex items-center gap-2">
      <nav
        aria-label="Pilih hari"
        className="flex items-center gap-0.5 rounded-full border-2 border-black bg-white p-1 shadow-[3px_3px_0_#000]"
      >
        <Link href="/" className={`${pill} ${gap === 0 ? on : off}`} aria-current={gap === 0 ? "page" : undefined}>
          <LinkPending>Hari ini</LinkPending>
        </Link>
        <Link href={dayHref(now, tomorrow)} className={`${pill} ${gap === 1 ? on : off}`} aria-current={gap === 1 ? "page" : undefined}>
          <LinkPending>Besok</LinkPending>
        </Link>
        {farther && (
          <span className={`${pill} ${on} whitespace-nowrap`} aria-current="page">
            {gap === 2 ? "Lusa" : `${HARI_PENDEK[weekday(date)]}, ${prettyDate(date)}`}
          </span>
        )}
      </nav>
      {gap > 0 && (
        <Link
          href={dayHref(now, addDays(date, -1))}
          className="grid h-9 w-9 place-items-center rounded-full border-2 border-black bg-white text-sm font-black transition hover:bg-neutral-100 active:translate-y-0.5"
          aria-label={`Mundur ke ${relativeDay(now, addDays(date, -1))}`}
        >
          <LinkPending>←</LinkPending>
        </Link>
      )}
      {canNext && (
        <Link
          href={dayHref(now, addDays(date, 1))}
          className="grid h-9 w-9 place-items-center rounded-full border-2 border-black bg-white text-sm font-black transition hover:bg-neutral-100 active:translate-y-0.5"
          aria-label={`Intip ${relativeDay(now, addDays(date, 1))}`}
        >
          <LinkPending>→</LinkPending>
        </Link>
      )}
    </div>
  );
}

/** Banner kuning di mode intip, biar jelas ini bukan hari ini dan nggak bisa dicentang. */
export function PreviewBanner({ now, date }: { now: string; date: string }) {
  const rel = relativeDay(now, date);
  return (
    <section className="relative overflow-hidden rounded-3xl border-2 border-black bg-yellow-300 p-4 pl-6 shadow-[4px_4px_0_#000]">
      <span className="stripes absolute inset-y-0 left-0 w-2.5 border-r-2 border-black" aria-hidden />
      <p className="text-xs font-black uppercase tracking-widest">Mode intip</p>
      <p className="mt-0.5 text-sm font-semibold">
        Ini rencana {rel === "besok" || rel === "lusa" ? `${rel}, ${prettyDate(date, true)}` : prettyDate(date, true)}. Cuma buat diliat
        dulu, centangnya nanti pas harinya.
      </p>
      <Link href="/" className="btn-ghost mt-3">
        <LinkPending>← Balik ke hari ini</LinkPending>
      </Link>
    </section>
  );
}
