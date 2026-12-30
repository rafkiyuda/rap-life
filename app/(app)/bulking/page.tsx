import { CheckItem } from "@/components/CheckItem";
import { Mascot } from "@/components/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { Progress } from "@/components/Progress";
import { SubmitButton } from "@/components/SubmitButton";
import { WeightChart } from "@/components/WeightChart";
import { addWeight, deleteWeight, toggleExercise, toggleMeal } from "@/app/actions";
import { getMealDay, getSettings, getWeights, getWorkoutDay } from "@/lib/data";
import { HARI_PENDEK, addDays, daysBetween, hhmm, prettyDate, today, weekday } from "@/lib/date";
import { kg } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Bulking · rap-life" };

export default async function BulkingPage() {
  const supabase = await createClient();
  const date = today();
  const weekStart = addDays(date, -6);
  const [settings, weights, meals, workout, weekChecks] = await Promise.all([
    getSettings(supabase),
    getWeights(supabase),
    getMealDay(supabase, date),
    getWorkoutDay(supabase, date),
    supabase.from("meal_checks").select("checked_on").gte("checked_on", weekStart).lte("checked_on", date),
  ]);

  const latest = weights[0]?.weight_kg ?? null;
  const start = settings?.start_weight_kg ?? weights[weights.length - 1]?.weight_kg ?? null;
  const target = settings?.target_weight_kg ?? null;
  const progress = latest != null && start != null && target != null && target !== start ? (latest - start) / (target - start) : null;
  const daysLeft = settings?.target_date ? daysBetween(date, settings.target_date) : null;
  const perWeek = latest != null && target != null && daysLeft && daysLeft > 0 ? ((target - latest) / daysLeft) * 7 : null;

  const perDay = new Map<string, number>();
  for (const c of weekChecks.data ?? []) perDay.set(c.checked_on, (perDay.get(c.checked_on) ?? 0) + 1);
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <>
      <PageHeader mascot="bunny" kicker="Menuju target" title="Bulking" />

      <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className="space-y-4">
      <section className="card-dark">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Awal</p>
            <p className="text-xl font-black">{kg(start)}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Sekarang</p>
            <p className="text-xl font-black">{kg(latest)}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Target</p>
            <p className="text-xl font-black">{kg(target)}</p>
          </div>
        </div>
        {progress != null && (
          <div className="mt-4 space-y-1.5">
            <Progress value={Math.max(0, progress)} max={1} dark />
            <p className="text-xs text-neutral-400">
              {Math.round(Math.max(0, progress) * 100)}% jalan
              {daysLeft != null && daysLeft > 0 ? ` · ${daysLeft} hari lagi` : ""}
              {perWeek != null && perWeek > 0 ? ` · butuh ~${perWeek.toFixed(2).replace(".", ",")} kg/minggu` : ""}
            </p>
          </div>
        )}
        {target == null && (
          <p className="mt-3 text-xs text-neutral-400">Isi berat awal dan target di menu Atur biar progresnya kelihatan.</p>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="section-title">
          <Mascot name="owl" size={32} /> Timbang badan
        </h2>
        <WeightChart logs={weights} target={target} />
        <form action={addWeight} className="grid grid-cols-[1fr_1fr_auto] gap-2">
          <input name="weight_kg" inputMode="decimal" placeholder="54,5" className="field" required aria-label="Berat (kg)" />
          <input name="logged_on" type="date" defaultValue={date} className="field" aria-label="Tanggal" />
          <SubmitButton>Catat</SubmitButton>
        </form>
        {weights.length > 0 && (
          <ul className="divide-y-2 divide-dashed divide-neutral-200">
            {weights.slice(0, 8).map((w, i) => {
              const prev = weights[i + 1];
              const diff = prev ? w.weight_kg - prev.weight_kg : null;
              return (
                <li key={w.id} className="flex items-center gap-3 py-2">
                  <span className="w-24 text-sm text-neutral-500">{prettyDate(w.logged_on, true)}</span>
                  <span className="flex-1 font-bold">{kg(w.weight_kg)}</span>
                  {diff != null && (
                    <span className="chip">
                      {diff > 0 ? "+" : ""}
                      {diff.toFixed(1).replace(".", ",")}
                    </span>
                  )}
                  <form action={deleteWeight.bind(null, w.id)}>
                    <button className="btn-x" aria-label="Hapus">×</button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      </div>

      <div className="space-y-4">
      <section className="card space-y-3">
        <h2 className="section-title">7 hari terakhir</h2>
        <div className="grid grid-cols-7 gap-1.5">
          {week.map((d) => {
            const n = perDay.get(d) ?? 0;
            const full = meals.length > 0 && n >= meals.length;
            return (
              <div key={d} className="text-center">
                <div
                  className={`mx-auto grid aspect-square w-full place-items-center rounded-xl border-2 border-black text-sm font-black ${
                    full ? "bg-black text-white" : n > 0 ? "bg-neutral-300" : "bg-white"
                  }`}
                >
                  {n}
                </div>
                <p className={`mt-1 text-[10px] font-bold ${d === date ? "text-black" : "text-neutral-400"}`}>
                  {HARI_PENDEK[weekday(d)]}
                </p>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-neutral-500">Angka = jumlah jadwal makan yang dicentang. Hitam = semua kelar.</p>
      </section>

      <section className="card space-y-2">
        <h2 className="section-title">
          <Mascot name="hamster" size={32} /> Makan hari ini
        </h2>
        {meals.map((m) => (
          <CheckItem key={m.id} label={m.name} sub={hhmm(m.slot_time)} checked={m.done} action={toggleMeal.bind(null, m.id, date)} />
        ))}
      </section>

      <section className="card space-y-2">
        <h2 className="section-title">
          <Mascot name="bear" size={32} /> Latihan
        </h2>
        {workout.today.length ? (
          workout.today.map((e) => (
            <CheckItem
              key={e.id}
              label={e.name}
              sub={[e.sets ? `${e.sets} set` : null, e.reps].filter(Boolean).join(" x ")}
              checked={e.done}
              action={toggleExercise.bind(null, e.id, date)}
            />
          ))
        ) : (
          <p className="text-sm text-neutral-500">Hari ini libur latihan. Jadwalnya:</p>
        )}
        {!workout.today.length && (
          <ul className="space-y-1 text-sm">
            {workout.all.map((e) => (
              <li key={e.id} className="flex justify-between gap-2">
                <span className="font-semibold">{e.name}</span>
                <span className="text-neutral-500">{e.days.map((d) => HARI_PENDEK[d]).join(", ")}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      </div>
      </div>
    </>
  );
}
