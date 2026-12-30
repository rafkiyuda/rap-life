import Link from "next/link";
import { CheckItem } from "@/components/CheckItem";
import { Mascot } from "@/components/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { Progress } from "@/components/Progress";
import { toggleExercise, toggleMeal, toggleSkincare } from "@/app/actions";
import { getBudgetMonth, getMealDay, getSettings, getSkincareDay, getWeights, getWorkoutDay } from "@/lib/data";
import { daysBetween, greeting, hhmm, prettyDate, today } from "@/lib/date";
import { kg, rupiahShort } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default async function TodayPage() {
  const supabase = await createClient();
  const date = today();
  const [settings, meals, workout, skin, weights, budget] = await Promise.all([
    getSettings(supabase),
    getMealDay(supabase, date),
    getWorkoutDay(supabase, date),
    getSkincareDay(supabase, date),
    getWeights(supabase, 30),
    getBudgetMonth(supabase, date),
  ]);

  const latest = weights[0];
  const start = settings?.start_weight_kg ?? weights[weights.length - 1]?.weight_kg ?? null;
  const target = settings?.target_weight_kg ?? null;
  const gained = latest && start ? latest.weight_kg - start : null;
  const toGo = latest && target ? target - latest.weight_kg : null;
  const daysLeft = settings?.target_date ? daysBetween(date, settings.target_date) : null;

  const mealsDone = meals.filter((m) => m.done).length;
  const skinToday = [...skin.pagi, ...skin.malam];
  const skinDone = skinToday.filter((s) => s.done).length;
  const allTodo = meals.length + workout.today.length + skinToday.length;
  const allDone = mealsDone + workout.today.filter((w) => w.done).length + skinDone;
  const left = budget.planned - budget.spent;

  return (
    <>
      <PageHeader mascot="cat" kicker={prettyDate(date, true)} title={`${greeting()}, ${settings?.display_name || "Rap"}`} />

      <div className="grid gap-4 lg:grid-cols-3">
      <section className="card-dark flex items-center gap-4">
        <div className="flex-1">
          <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">Progres hari ini</p>
          <p className="mt-1 text-4xl font-black">
            {allDone}
            <span className="text-neutral-500">/{allTodo}</span>
          </p>
          <div className="mt-3">
            <Progress value={allDone} max={allTodo} dark />
          </div>
        </div>
        <Mascot name="penguin" size={72} />
      </section>

      <div className="grid grid-cols-2 gap-3 lg:col-span-2 lg:gap-4">
        <Link href="/bulking" className="card block">
          <p className="label">Berat terakhir</p>
          <p className="text-2xl font-black">{kg(latest?.weight_kg)}</p>
          <p className="mt-1 text-xs text-neutral-500">
            {toGo != null
              ? toGo > 0
                ? `${kg(toGo)} lagi ke target`
                : "Target kecapai!"
              : gained != null
                ? `${gained >= 0 ? "+" : ""}${kg(gained)} dari awal`
                : "Belum ada catatan"}
            {daysLeft != null && daysLeft > 0 ? ` · ${daysLeft} hari` : ""}
          </p>
        </Link>
        <Link href="/budget" className="card-soft block">
          <p className="label">Sisa budget</p>
          <p className="text-2xl font-black">{rupiahShort(left)}</p>
          <p className="mt-1 text-xs text-neutral-500">
            {rupiahShort(budget.spent)} kepake dari {rupiahShort(budget.planned)}
          </p>
        </Link>
      </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-3">
      <section className="card space-y-2">
        <h2 className="section-title">
          <Mascot name="bunny" size={32} /> Makan <span className="chip ml-auto">{mealsDone}/{meals.length}</span>
        </h2>
        {meals.map((m) => (
          <CheckItem key={m.id} label={m.name} sub={hhmm(m.slot_time)} checked={m.done} action={toggleMeal.bind(null, m.id, date)} />
        ))}
      </section>

      {workout.today.length > 0 && (
        <section className="card space-y-2">
          <h2 className="section-title">
            <Mascot name="bear" size={32} /> Latihan
            <span className="chip ml-auto">
              {workout.today.filter((w) => w.done).length}/{workout.today.length}
            </span>
          </h2>
          {workout.today.map((e) => (
            <CheckItem
              key={e.id}
              label={e.name}
              sub={[e.sets ? `${e.sets} set` : null, e.reps].filter(Boolean).join(" x ")}
              checked={e.done}
              action={toggleExercise.bind(null, e.id, date)}
            />
          ))}
        </section>
      )}

      <section className="card space-y-2">
        <h2 className="section-title">
          <Mascot name="panda" size={32} /> Skincare <span className="chip ml-auto">{skinDone}/{skinToday.length}</span>
        </h2>
        {(["pagi", "malam"] as const).map((r) =>
          skin[r].length ? (
            <div key={r} className="space-y-2">
              <p className="label pt-1">{r}</p>
              {skin[r].map((s) => (
                <CheckItem
                  key={s.id}
                  label={s.name}
                  sub={s.product ? [s.product.brand, s.product.name].filter(Boolean).join(" ") : null}
                  checked={s.done}
                  action={toggleSkincare.bind(null, s.id, date)}
                />
              ))}
            </div>
          ) : null,
        )}
        {!skinToday.length && <p className="text-sm text-neutral-500">Belum ada langkah buat hari ini.</p>}
      </section>
      </div>
    </>
  );
}
