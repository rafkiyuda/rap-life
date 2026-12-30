import Link from "next/link";
import { ClashCard } from "@/components/ClashCard";
import { Mascot } from "@/components/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { SubmitButton } from "@/components/SubmitButton";
import {
  addCompetition,
  addEvent,
  addStage,
  deleteEvent,
  deleteStage,
  setCompetitionStatus,
  toggleStageDone,
} from "@/app/actions";
import { addDays, daysBetween, hhmm, prettyDate, today } from "@/lib/date";
import { clashDetails, getCompetitionsWithStages, getEventsInRange, getStagesInRange } from "@/lib/lomba";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Lomba · rap-life" };

function when(date: string, end: string | null) {
  return end ? `${prettyDate(date)} – ${prettyDate(end)}` : prettyDate(date, true);
}

function countdown(now: string, date: string, end: string | null) {
  if (date <= now && now <= (end ?? date)) return end && end !== now ? "lagi jalan" : "hari ini";
  const n = daysBetween(now, date);
  if (n === 1) return "besok";
  return n > 0 ? `${n} hari lagi` : "lewat";
}

export default async function LombaPage() {
  const supabase = await createClient();
  const now = today();
  const horizon = addDays(now, 120);
  const [{ ok, comps }, stages, events] = await Promise.all([
    getCompetitionsWithStages(supabase),
    getStagesInRange(supabase, now, horizon),
    getEventsInRange(supabase, now, horizon),
  ]);

  if (!ok) {
    return (
      <>
        <PageHeader mascot="fox" kicker="Jadwal lomba" title="Lomba" />
        <section className="card">
          <p className="font-semibold">Tabel lomba belum ada.</p>
          <p className="text-sm text-neutral-500">Jalanin migration 20261231010000_competitions.sql di Supabase dulu.</p>
        </section>
      </>
    );
  }

  const activeStages = stages.filter((s) => s.comp.status === "active");
  const clashes = clashDetails(activeStages);
  const next = activeStages.filter((s) => !s.done).slice(0, 8);
  const active = comps.filter((c) => c.status === "active");
  const other = comps.filter((c) => c.status !== "active");

  return (
    <>
      <PageHeader mascot="fox" kicker="Jadwal lomba" title="Lomba" />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <section className="card-dark space-y-3 lg:col-span-2">
          <h2 className="section-title">Yang paling dekat</h2>
          {next.length ? (
            <ul className="space-y-2">
              {next.map((s) => (
                <li key={s.id} className="flex items-start gap-3">
                  <span className="mt-0.5 w-12 shrink-0 rounded-md bg-white px-1 py-0.5 text-center text-[10px] font-black text-black">
                    {s.comp.short_name}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-tight">{s.label}</span>
                    <span className="block text-xs text-neutral-400">
                      {when(s.date, s.end_date)}
                      {s.start_time ? ` · ${hhmm(s.start_time)}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-bold text-neutral-300">{countdown(now, s.date, s.end_date)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-neutral-400">Belum ada tahapan lomba ke depan.</p>
          )}
        </section>

        <section className="card space-y-3">
          <h2 className="section-title">
            <Mascot name="owl" size={32} /> Bentrok
          </h2>
          {clashes.length ? (
            <ul className="space-y-2">
              {clashes.map((c) => (
                <li key={c.date}>
                  <ClashCard detail={c} title={prettyDate(c.date, true)} href={`/kalender?m=${c.date.slice(0, 7)}&d=${c.date}#hari`} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-neutral-500">Nggak ada jadwal yang bentrok di 4 bulan ke depan.</p>
          )}
          <p className="text-xs text-neutral-500">Bentrok = 2 lomba atau lebih punya tahapan yang mulai, selesai, atau jatuh di hari yang sama. Isi catatan di tahapan (misal lagi ke luar kota) biar penjelasannya ikut.</p>
        </section>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        {active.map((c) => (
          <section key={c.id} className="card min-w-0 space-y-3">
            <div className="flex items-start gap-2">
              <span className="rounded-lg bg-black px-2 py-1 text-xs font-black text-white">{c.short_name}</span>
              <div className="min-w-0 flex-1">
                <h2 className="font-black leading-tight">{c.name}</h2>
                <p className="text-xs text-neutral-500">{[c.organizer, c.category].filter(Boolean).join(" · ")}</p>
              </div>
            </div>
            <ol className="space-y-1">
              {c.stages.map((s) => {
                const past = (s.end_date ?? s.date) < now;
                return (
                  <li key={s.id} className={`flex items-center gap-2 text-sm ${past || s.done ? "opacity-50" : ""}`}>
                    <form action={toggleStageDone.bind(null, s.id, s.done)}>
                      <button
                        className={`grid h-5 w-5 place-items-center rounded-md border-2 border-black text-[10px] font-black ${s.done ? "bg-black text-white" : "bg-white"}`}
                        aria-label={s.done ? "Tandai belum" : "Tandai kelar"}
                      >
                        {s.done ? "✓" : ""}
                      </button>
                    </form>
                    <span className="w-24 shrink-0 text-xs tabular-nums text-neutral-500">{when(s.date, s.end_date)}</span>
                    <span className={`min-w-0 flex-1 ${s.done ? "line-through" : ""}`}>
                      {s.label}
                      {s.note && <span className="block text-xs text-neutral-500">{s.note}</span>}
                    </span>
                    <form action={deleteStage.bind(null, s.id)}>
                      <button className="btn-x" aria-label="Hapus tahapan">×</button>
                    </form>
                  </li>
                );
              })}
            </ol>
            {c.notes && <p className="rounded-2xl bg-neutral-100 p-3 text-xs text-neutral-600">{c.notes}</p>}
            <details>
              <summary className="cursor-pointer text-xs font-bold text-neutral-500">tambah tahapan</summary>
              <form action={addStage} className="mt-2 space-y-2 rounded-2xl bg-neutral-100 p-3">
                <input type="hidden" name="competition_id" value={c.id} />
                <input name="label" placeholder="misal: Technical Meeting" className="field" required />
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="label">Tanggal</span>
                    <input name="date" type="date" className="field" required />
                  </label>
                  <label className="block">
                    <span className="label">Sampai (opsional)</span>
                    <input name="end_date" type="date" className="field" />
                  </label>
                  <label className="block">
                    <span className="label">Jam mulai</span>
                    <input name="start_time" type="time" className="field" />
                  </label>
                  <label className="block">
                    <span className="label">Jam selesai</span>
                    <input name="end_time" type="time" className="field" />
                  </label>
                </div>
                <input name="note" placeholder="catatan (opsional), misal: lagi di Korea" className="field" />
                <SubmitButton className="btn w-full">Tambah tahapan</SubmitButton>
              </form>
            </details>
            <div className="flex gap-2">
              <form action={setCompetitionStatus.bind(null, c.id, "done")}>
                <button className="btn-ghost">Udah selesai</button>
              </form>
              <form action={setCompetitionStatus.bind(null, c.id, "dropped")}>
                <button className="btn-ghost">Mundur</button>
              </form>
            </div>
          </section>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <section className="card space-y-3">
          <h2 className="section-title">
            <Mascot name="penguin" size={32} /> Meeting & lainnya
          </h2>
          {events.length ? (
            <ul className="divide-y-2 divide-dashed divide-neutral-200">
              {events.map((e) => (
                <li key={e.id} className="flex items-center gap-2 py-2">
                  <span className="w-28 shrink-0 text-xs tabular-nums text-neutral-500">
                    {when(e.date, e.end_date)}
                    {e.start_time ? ` · ${hhmm(e.start_time)}` : ""}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{e.title}</span>
                    <span className="block text-xs text-neutral-500">{[e.kind, e.location].filter(Boolean).join(" · ")}</span>
                  </span>
                  <form action={deleteEvent.bind(null, e.id)}>
                    <button className="btn-x" aria-label="Hapus acara">×</button>
                  </form>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-neutral-500">Belum ada meeting atau acara lain ke depan.</p>
          )}
          <form action={addEvent} className="space-y-2 rounded-2xl bg-neutral-100 p-3">
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <input name="title" placeholder="misal: Meeting tim IAF" className="field" required />
              <select name="kind" className="field w-auto">
                <option value="meeting">meeting</option>
                <option value="kelas">kelas</option>
                <option value="pribadi">pribadi</option>
                <option value="lain">lain</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input name="date" type="date" defaultValue={now} className="field" required aria-label="Tanggal" />
              <input name="start_time" type="time" className="field" aria-label="Jam mulai" />
              <input name="end_time" type="time" className="field" aria-label="Jam selesai" />
            </div>
            {active.length > 0 && (
              <select name="competition_id" className="field" defaultValue="">
                <option value="">(nggak terkait lomba)</option>
                {active.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.short_name} · {c.name}
                  </option>
                ))}
              </select>
            )}
            <SubmitButton className="btn w-full">Tambah acara</SubmitButton>
          </form>
        </section>

        <section className="card space-y-3">
          <h2 className="section-title">Tambah lomba</h2>
          <form action={addCompetition} className="space-y-2">
            <div className="grid grid-cols-[1fr_6rem] gap-2">
              <input name="name" placeholder="Nama lomba" className="field" required />
              <input name="short_name" placeholder="Singkatan" className="field" required maxLength={8} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input name="organizer" placeholder="Penyelenggara" className="field" />
              <input name="category" placeholder="Kategori" className="field" />
            </div>
            <input name="notes" placeholder="Catatan" className="field" />
            <SubmitButton className="btn w-full">Tambah lomba</SubmitButton>
          </form>
          {other.length > 0 && (
            <div className="space-y-1 border-t-2 border-dashed border-neutral-200 pt-3">
              <p className="label">Udah selesai / mundur</p>
              {other.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate">
                    <b>{c.short_name}</b> · {c.status === "done" ? "selesai" : "mundur"}
                  </span>
                  <form action={setCompetitionStatus.bind(null, c.id, "active")}>
                    <button className="btn-ghost">Aktifin lagi</button>
                  </form>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
