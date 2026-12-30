import Link from "next/link";
import { Mascot } from "@/components/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { DayAgenda } from "@/components/DayAgenda";
import { getCalendarMonth, getDayAgenda, type CalendarDay } from "@/lib/data";
import { HARI_PENDEK, prettyDate, prettyMonth, shiftMonth, today, weekday } from "@/lib/date";
import { kg, rupiahShort } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Kalender · rap-life" };

type Level = "none" | "partial" | "full" | "off";

function level(done: number, planned: number): Level {
  if (planned === 0) return "off";
  if (done >= planned) return "full";
  return done > 0 ? "partial" : "none";
}

const DOT: Record<Level, string> = {
  full: "bg-black border-black",
  partial: "bg-neutral-400 border-black",
  none: "bg-white border-neutral-400",
  off: "border-transparent",
};

function Dot({ l, label }: { l: Level; label: string }) {
  if (l === "off") return <span className="h-1.5 w-1.5 shrink-0 sm:h-2.5 sm:w-2.5" aria-hidden />;
  return <span title={label} className={`h-1.5 w-1.5 shrink-0 rounded-full border sm:h-2.5 sm:w-2.5 sm:border-2 ${DOT[l]}`} />;
}


export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ m?: string; d?: string }>;
}) {
  const { m, d } = await searchParams;
  const now = today();
  const ym = m && /^\d{4}-\d{2}$/.test(m) ? m : (d?.slice(0, 7) ?? now.slice(0, 7));
  const supabase = await createClient();
  const days = await getCalendarMonth(supabase, ym);

  const selected =
    (d && days.find((x) => x.date === d)) || days.find((x) => x.date === now) || days[0];
  const agenda = await getDayAgenda(supabase, selected.date);

  // Senin di kolom pertama
  const lead = (weekday(days[0].date) + 6) % 7;
  const cells: (CalendarDay | null)[] = [...Array(lead).fill(null), ...days];
  while (cells.length % 7) cells.push(null);

  const past = days.filter((x) => x.date <= now);
  const trainingDays = past.filter((x) => x.workoutsPlanned > 0);
  const trainingDone = trainingDays.filter((x) => x.workouts >= x.workoutsPlanned).length;
  const mealFull = past.filter((x) => x.mealsPlanned > 0 && x.meals >= x.mealsPlanned).length;
  const spentMonth = days.reduce((a, x) => a + x.spent, 0);
  const weighIns = days.filter((x) => x.weight != null);

  return (
    <>
      <PageHeader mascot="owl" kicker="Sebulan sekilas" title="Kalender" />

      <div className="flex items-center justify-between lg:justify-start lg:gap-4">
        <Link href={`/kalender?m=${shiftMonth(ym, -1)}`} className="btn-ghost" aria-label="Bulan sebelumnya">
          ←
        </Link>
        <p className="font-black capitalize">{prettyMonth(ym)}</p>
        <Link href={`/kalender?m=${shiftMonth(ym, 1)}`} className="btn-ghost" aria-label="Bulan berikutnya">
          →
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <div className="card">
          <p className="label">Latihan kelar</p>
          <p className="text-2xl font-black">
            {trainingDone}
            <span className="text-neutral-400">/{trainingDays.length}</span>
          </p>
        </div>
        <div className="card">
          <p className="label">Makan lengkap</p>
          <p className="text-2xl font-black">
            {mealFull}
            <span className="text-neutral-400">/{past.length}</span>
          </p>
        </div>
        <div className="card-soft">
          <p className="label">Timbang</p>
          <p className="text-2xl font-black">{weighIns.length}x</p>
          {weighIns.length > 0 && (
            <p className="text-xs text-neutral-500">terakhir {kg(weighIns[weighIns.length - 1].weight)}</p>
          )}
        </div>
        <div className="card-dark">
          <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">Pengeluaran</p>
          <p className="text-2xl font-black">{rupiahShort(spentMonth)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="card min-w-0 space-y-3 p-3 sm:p-4">
          <div className="grid grid-cols-7 gap-0.5 text-center text-[11px] font-bold uppercase text-neutral-500 lg:gap-2">
            {[1, 2, 3, 4, 5, 6, 0].map((x) => (
              <span key={x} className="truncate">{HARI_PENDEK[x]}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-0.5 sm:gap-1 lg:gap-2">
            {cells.map((c, i) => {
              if (!c) return <span key={i} />;
              const isToday = c.date === now;
              const isSel = c.date === selected.date;
              const future = c.date > now;
              return (
                <Link
                  key={c.date}
                  href={`/kalender?m=${ym}&d=${c.date}#hari`}
                  className={`flex aspect-square min-w-0 flex-col overflow-hidden rounded-lg border-2 p-0.5 transition sm:rounded-xl sm:p-1 lg:aspect-auto lg:min-h-24 lg:rounded-2xl lg:p-2 ${
                    isSel
                      ? "border-black bg-black text-white"
                      : isToday
                        ? "border-black bg-white shadow-[2px_2px_0_#000]"
                        : "border-neutral-200 bg-white hover:border-black"
                  } ${future && !isSel ? "opacity-50" : ""}`}
                >
                  <span className="flex items-start justify-between gap-0.5">
                    <span className="text-[11px] font-black leading-none sm:text-xs lg:text-sm">{Number(c.date.slice(8))}</span>
                    {c.clash ? (
                      <span
                        title={`Bentrok: ${c.clash.join(" + ")}`}
                        className={`grid h-3 w-3 shrink-0 place-items-center rounded-full text-[8px] font-black leading-none sm:h-4 sm:w-4 sm:text-[10px] ${
                          isSel ? "bg-white text-black" : "bg-black text-white"
                        }`}
                      >
                        !
                      </span>
                    ) : c.lomba.length > 0 ? (
                      <span title={c.lomba.join(", ")} className={`h-2 w-2 shrink-0 rounded-sm lg:hidden ${isSel ? "bg-white" : "bg-black"}`} />
                    ) : c.lombaOngoing || c.events > 0 ? (
                      <span className={`h-2 w-2 shrink-0 rounded-sm border lg:hidden ${isSel ? "border-white" : "border-black"}`} />
                    ) : null}
                  </span>
                  {c.lomba.length > 0 && (
                    <span className="mt-1 hidden flex-wrap gap-0.5 lg:flex">
                      {c.lomba.slice(0, 3).map((n) => (
                        <span
                          key={n}
                          className={`rounded px-1 text-[9px] font-black leading-tight ${isSel ? "bg-white text-black" : "bg-black text-white"}`}
                        >
                          {n}
                        </span>
                      ))}
                    </span>
                  )}
                  <span className="mt-auto flex justify-center gap-px sm:gap-0.5 lg:justify-start lg:gap-1">
                    <Dot l={level(c.meals, c.mealsPlanned)} label="makan" />
                    <Dot l={level(c.workouts, c.workoutsPlanned)} label="latihan" />
                    <Dot l={level(c.skincare, c.skincarePlanned)} label="skincare" />
                  </span>
                  <span className="hidden text-[11px] leading-tight lg:block">
                    {c.weight != null && <b className="block">{kg(c.weight)}</b>}
                    {c.spent > 0 && <span className={isSel ? "text-neutral-300" : "text-neutral-500"}>-{rupiahShort(c.spent)}</span>}
                  </span>
                  {c.weight != null && (
                    <span className={`mx-auto mt-0.5 h-1 w-3 rounded-full lg:hidden ${isSel ? "bg-white" : "bg-black"}`} />
                  )}
                </Link>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-500">
            <span className="w-full font-semibold text-black">Klik tanggal buat lihat jadwal dan jamnya.</span>
            <span>Titik: makan · latihan · skincare</span>
            <span className="flex items-center gap-1">
              <Dot l="full" label="" /> semua kelar
            </span>
            <span className="flex items-center gap-1">
              <Dot l="partial" label="" /> sebagian
            </span>
            <span className="flex items-center gap-1">
              <Dot l="none" label="" /> belum
            </span>
            <span className="lg:hidden">Garis bawah: ada timbang</span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-sm bg-black" /> ada tahapan lomba
            </span>
            <span className="flex items-center gap-1">
              <span className="grid h-3 w-3 place-items-center rounded-full bg-black text-[8px] font-black text-white">!</span> bentrok
            </span>
          </div>
        </section>

        <section id="hari" className="card min-w-0 scroll-mt-4 space-y-3 lg:sticky lg:top-6">
          <h2 className="section-title">
            <Mascot name="penguin" size={32} /> {prettyDate(selected.date, true)}
            {selected.weight != null && <span className="chip ml-auto">{kg(selected.weight)}</span>}
          </h2>
          <DayAgenda entries={agenda.entries} transactions={agenda.transactions} future={selected.date > now} clash={agenda.clash} />
          {selected.date === now && (
            <Link href="/" className="btn w-full">
              Buka checklist hari ini
            </Link>
          )}
        </section>
      </div>
    </>
  );
}
