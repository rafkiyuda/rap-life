import Link from "next/link";
import { CheckItem } from "@/components/CheckItem";
import { PreviewItem } from "@/components/PreviewItem";
import { DayAgenda } from "@/components/DayAgenda";
import { DaySwitcher, MAX_PREVIEW_DAYS, PreviewBanner } from "@/components/DaySwitcher";
import { WorkoutCard } from "@/components/WorkoutCard";
import { Mascot } from "@/components/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { Progress } from "@/components/Progress";
import { toggleMeal, toggleSkincare, toggleTodo } from "@/app/actions";
import { getBudgetMonth, getDayAgenda, getMealDay, getSettings, getSkincareDay, getTodos, getWeights, getWorkoutDay } from "@/lib/data";
import { daysBetween, greeting, hhmm, prettyDate, relativeDay, today } from "@/lib/date";
import { kg, rupiahShort } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { getUpcomingStages } from "@/lib/lomba";
import { getEnglish } from "@/lib/english";

export default async function TodayPage({ searchParams }: { searchParams: Promise<{ hari?: string }> }) {
  const supabase = await createClient();
  const now = today();
  // ?hari=YYYY-MM-DD buka mode intip hari depan (maks MAX_PREVIEW_DAYS hari). Selain itu balik ke hari ini.
  const { hari } = await searchParams;
  const ahead = hari && /^\d{4}-\d{2}-\d{2}$/.test(hari) ? daysBetween(now, hari) : 0;
  const date = hari && ahead > 0 && ahead <= MAX_PREVIEW_DAYS ? hari : now;
  /** Mode intip: semua cuma ditampilin, nggak ada yang bisa dicentang, jadi nggak ada catatan masuk ke hari yang salah. */
  const preview = date !== now;
  const rel = relativeDay(now, date);
  const Rel = rel.charAt(0).toUpperCase() + rel.slice(1);
  const [settings, meals, workout, skin, weights, budget, upcoming, todo, english, agenda] = await Promise.all([
    getSettings(supabase),
    getMealDay(supabase, date),
    getWorkoutDay(supabase, date),
    getSkincareDay(supabase, date),
    getWeights(supabase, 30),
    getBudgetMonth(supabase, date),
    getUpcomingStages(supabase, date, 45),
    getTodos(supabase),
    getEnglish(supabase, date),
    preview ? getDayAgenda(supabase, date) : null,
  ]);
  const todoNow = todo.todos.filter((t) => !t.done && t.due_date && t.due_date <= date);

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
  const planned = allTodo + (todo.ok ? todoNow.length : 0);
  const firstTimed = agenda?.entries.find((e) => e.time)?.time ?? null;

  return (
    <>
      <PageHeader
        mascot="cat"
        kicker={prettyDate(date, true)}
        title={preview ? `Intip ${rel}` : `${greeting()}, ${settings?.display_name || "Rap"}`}
      />
      <DaySwitcher now={now} date={date} />
      {preview && <PreviewBanner now={now} date={date} />}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {preview ? (
        <section className="card-dark flex items-center gap-4">
          <div className="flex-1">
            <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">Yang nunggu {rel}</p>
            <p className="mt-1 text-4xl font-black">
              {planned}
              <span className="text-base font-bold text-neutral-500"> hal</span>
            </p>
            <p className="mt-2 text-xs text-neutral-400">
              {[
                `${meals.length} makan`,
                workout.today.length ? `${workout.today.length} gerakan latihan` : "libur latihan",
                `${skinToday.length} langkah skincare`,
                todo.ok ? `${todoNow.length} to-do` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {firstTimed && <p className="mt-1 text-xs font-bold text-white">Mulai jam {hhmm(firstTimed)}</p>}
          </div>
          <Mascot name="penguin" size={72} />
        </section>
      ) : (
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
      )}

      {preview && agenda ? (
        <section className="card space-y-3 lg:col-span-2">
          <h2 className="section-title">
            <Mascot name="owl" size={32} /> Jadwal {rel}
            <Link href={`/kalender?d=${date}`} className="chip ml-auto">
              kalender →
            </Link>
          </h2>
          <DayAgenda entries={agenda.entries} transactions={[]} future clash={agenda.clash} showMoney={false} />
        </section>
      ) : (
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
      )}
      </div>

      {upcoming.length > 0 && (
        <Link href="/lomba" className="card block space-y-2">
          <h2 className="section-title">
            <Mascot name="fox" size={32} /> Lomba berikutnya
          </h2>
          <ul className="grid gap-2 lg:grid-cols-3">
            {upcoming.slice(0, 3).map((s) => (
              <li key={s.id} className="flex items-start gap-2">
                <span className="mt-0.5 rounded-md bg-black px-1.5 py-0.5 text-[10px] font-black text-white">{s.comp.short_name}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{s.label}</span>
                  <span className="block text-xs text-neutral-500">
                    {s.end_date ? `${prettyDate(s.date)} – ${prettyDate(s.end_date)}` : prettyDate(s.date, true)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Link>
      )}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
      <section className="card space-y-2">
        <h2 className="section-title">
          <Mascot name="bunny" size={32} /> Makan{" "}
          <span className="chip ml-auto">{preview ? `${meals.length}x` : `${mealsDone}/${meals.length}`}</span>
        </h2>
        {meals.map((m) =>
          preview ? (
            <PreviewItem key={m.id} label={m.name} sub={hhmm(m.slot_time)} />
          ) : (
            <CheckItem key={m.id} label={m.name} sub={hhmm(m.slot_time)} checked={m.done} action={toggleMeal.bind(null, m.id, date)} />
          ),
        )}
      </section>

      {todo.ok && (
        <section className="card space-y-2">
          <h2 className="section-title">
            <Mascot name="hamster" size={32} /> To-do
            <Link href="/todo" className="chip ml-auto">
              semua →
            </Link>
          </h2>
          {todoNow.length ? (
            todoNow.slice(0, 5).map((t) =>
              preview ? (
                <PreviewItem
                  key={t.id}
                  label={t.title}
                  sub={
                    [
                      t.due_date && t.due_date < date
                        ? t.due_date < now
                          ? "telat"
                          : `belum kelar dari ${relativeDay(now, t.due_date)}`
                        : t.due_time
                          ? hhmm(t.due_time)
                          : null,
                      t.notes,
                    ]
                      .filter(Boolean)
                      .join(" · ") || null
                  }
                />
              ) : (
              <CheckItem
                key={t.id}
                label={t.title}
                sub={[t.due_date && t.due_date < date ? "telat" : t.due_time ? hhmm(t.due_time) : null, t.notes].filter(Boolean).join(" · ") || null}
                checked={t.done}
                action={toggleTodo.bind(null, t.id, t.done)}
              />
              ),
            )
          ) : (
            <p className="text-sm text-neutral-500">Nggak ada to-do buat {rel}.</p>
          )}
        </section>
      )}

      {!preview && english.ok && english.lessons.length > 0 && (
        <Link href="/english" className="card block space-y-2">
          <h2 className="section-title">
            <Mascot name="owl" size={32} /> English
            <span className="chip ml-auto">
              {english.streak} {english.streak === 1 ? "day" : "days"} streak
            </span>
          </h2>
          {english.isSunday ? (
            <p className="text-sm">
              <span className="font-semibold">{english.doneToday ? "Done today" : "Tonight"}: Sunday review</span>
              <span className="block text-xs text-neutral-500">30 min review of this week&apos;s patterns, no new lesson</span>
            </p>
          ) : (
            english.current && (
              <p className="text-sm">
                <span className="font-semibold">
                  {english.doneToday ? "Done today" : "Tonight"}: lesson {english.current.day_no}, {english.current.title}
                </span>
                <span className="block text-xs text-neutral-500">
                  15 min grammar + 15 min talk with Claude
                  {(english.wordsByLesson.get(english.current.day_no)?.length ?? 0) > 0
                    ? ` · ${english.wordsByLesson.get(english.current.day_no)?.length} new words`
                    : ""}
                </span>
              </p>
            )
          )}
          <Progress value={english.todayLogs.reduce((s, l) => s + l.minutes, 0)} max={settings?.english_daily_minutes || 30} />
        </Link>
      )}

      {preview && english.ok && english.lessons.length > 0 && (english.isSunday || english.current) && (
        <Link href="/english" className="card block space-y-2">
          <h2 className="section-title">
            <Mascot name="owl" size={32} /> English <span className="chip ml-auto">malamnya</span>
          </h2>
          <p className="text-sm">
            <span className="font-semibold">
              {english.isSunday ? "Sunday review" : `Lesson ${english.current?.day_no}, ${english.current?.title}`}
            </span>
            <span className="block text-xs text-neutral-500">
              {english.isSunday
                ? "30 min review of this week's patterns, no new lesson"
                : `15 min grammar + 15 min talk with Claude${
                    english.current && (english.wordsByLesson.get(english.current.day_no)?.length ?? 0) > 0
                      ? ` · ${english.wordsByLesson.get(english.current.day_no)?.length} new words`
                      : ""
                  }`}
            </span>
          </p>
        </Link>
      )}

      <WorkoutCard date={date} today={workout.today} all={workout.all} next={workout.next} preview={preview} dayWord={Rel} />

      <section className="card space-y-2">
        <h2 className="section-title">
          <Mascot name="panda" size={32} /> Skincare{" "}
          <span className="chip ml-auto">{preview ? `${skinToday.length} langkah` : `${skinDone}/${skinToday.length}`}</span>
        </h2>
        {(["pagi", "malam"] as const).map((r) =>
          skin[r].length ? (
            <div key={r} className="space-y-2">
              <p className="label pt-1">
                {r}
                {skin.times[r] ? ` · ${hhmm(skin.times[r])}` : ""}
              </p>
              {skin[r].map((s) =>
                preview ? (
                  <PreviewItem
                    key={s.id}
                    label={s.name}
                    sub={s.product ? [s.product.brand, s.product.name].filter(Boolean).join(" ") : null}
                  />
                ) : (
                <CheckItem
                  key={s.id}
                  label={s.name}
                  sub={s.product ? [s.product.brand, s.product.name].filter(Boolean).join(" ") : null}
                  checked={s.done}
                  action={toggleSkincare.bind(null, s.id, date)}
                />
                ),
              )}
            </div>
          ) : null,
        )}
        {!skinToday.length && <p className="text-sm text-neutral-500">Belum ada langkah buat {rel}.</p>}
      </section>
      </div>
    </>
  );
}
