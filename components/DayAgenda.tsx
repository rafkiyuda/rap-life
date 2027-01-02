import type { AgendaEntry } from "@/lib/data";
import type { ClashDetail } from "@/lib/lomba";
import { ClashCard } from "./ClashCard";
import { TONES, type Tone } from "@/lib/tones";

function toneOf(e: AgendaEntry): Tone | null {
  if (e.tone) return e.tone;
  if (e.kind === "makan" || e.kind === "latihan" || e.kind === "skincare" || e.kind === "timbang") return e.kind;
  return null;
}
import { TZ, hhmm } from "@/lib/date";
import { rupiah } from "@/lib/format";

function timeLabel(e: AgendaEntry) {
  if (e.time) return e.end ? `${hhmm(e.time)}–${hhmm(e.end)}` : hhmm(e.time);
  if (e.slot === "allday") return "seharian";
  if (e.slot === "pagi") return "pagi";
  if (e.slot === "malam") return "malam";
  return "kapan aja";
}

function Status({ e, future }: { e: AgendaEntry; future: boolean }) {
  if (e.planned === 0) return null;
  const full = e.done >= e.planned;
  const label = e.planned === 1 ? (full ? "kelar" : future ? "nanti" : "belum") : `${e.done}/${e.planned}`;
  return (
    <span
      className={`shrink-0 rounded-full border-2 px-2 py-0.5 text-[11px] font-bold ${
        full ? "border-black bg-black text-white" : e.done > 0 ? "border-black bg-neutral-300" : "border-neutral-300 text-neutral-500"
      }`}
    >
      {label}
    </span>
  );
}

const jamFmt = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
function jam(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : jamFmt.format(d).replace(":", ".");
}

export function DayAgenda({
  entries,
  transactions,
  future,
  clash = null,
  showMoney = true,
}: {
  /** false = sembunyiin bagian pengeluaran & pemasukan (misal di mode intip hari depan). */
  showMoney?: boolean;
  clash?: ClashDetail | null;
  entries: AgendaEntry[];
  transactions: { id: string; amount: number; note: string | null; createdAt: string; category: string; income: boolean }[];
  future: boolean;
}) {
  return (
    <div className="space-y-4">
      {clash && <ClashCard detail={clash} dark />}
      {entries.length ? (
        <ol className="relative space-y-2 before:absolute before:bottom-2 before:left-[4.25rem] before:top-2 before:w-0.5 before:bg-neutral-200">
          {entries.map((e) => (
            <li key={e.key} className="relative flex items-start gap-3">
              <span className="w-14 shrink-0 pt-0.5 text-right text-xs font-bold tabular-nums text-neutral-500">{timeLabel(e)}</span>
              {(() => {
                const t = toneOf(e);
                const filled = e.planned ? e.done >= e.planned : true;
                return (
                  <span
                    className={`relative z-10 mt-1 h-3 w-3 shrink-0 rounded-full border-2 ${
                      t ? `${TONES[t].ring} ${filled ? TONES[t].fill : "bg-white"}` : `border-black ${filled && e.planned ? "bg-black" : "bg-white"}`
                    }`}
                  />
                );
              })()}
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-tight">
                  {e.badge && (
                    <span
                      className={`mr-1.5 inline-block rounded-md px-1.5 py-px align-middle text-[10px] font-black uppercase ${
                        toneOf(e) ? `border border-black ${TONES[toneOf(e)!].chip}` : "border border-black"
                      }`}
                    >
                      {e.badge}
                    </span>
                  )}
                  {e.title}
                </span>
                {e.sub && <span className="block truncate text-xs text-neutral-500">{e.sub}</span>}
              </span>
              <Status e={e} future={future} />
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-neutral-500">Nggak ada jadwal di hari ini.</p>
      )}

      {showMoney && (
      <div className="border-t-2 border-dashed border-neutral-200 pt-3">
        <p className="label">Pengeluaran & pemasukan</p>
        {transactions.length ? (
          <ul className="space-y-1 text-sm">
            {transactions.map((t) => (
              <li key={t.id} className="flex items-baseline justify-between gap-2">
                <span className="w-12 shrink-0 text-xs tabular-nums text-neutral-500">{jam(t.createdAt)}</span>
                <span className="min-w-0 flex-1 truncate">
                  <b>{t.category}</b>
                  {t.note ? <span className="text-neutral-500"> · {t.note}</span> : null}
                </span>
                <span className="font-bold">
                  {t.income ? "+" : "-"}
                  {rupiah(t.amount)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-neutral-500">Nggak ada transaksi.</p>
        )}
      </div>
      )}
    </div>
  );
}
