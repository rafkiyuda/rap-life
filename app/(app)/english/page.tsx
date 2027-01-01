import Link from "next/link";
import { Mascot } from "@/components/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { Progress } from "@/components/Progress";
import { SubmitButton } from "@/components/SubmitButton";
import { deleteEnglishLog, logEnglish, saveEnglishGoal } from "@/app/actions";
import { getSettings } from "@/lib/data";
import { getEnglish } from "@/lib/english";
import { HARI_PENDEK, daysBetween, prettyDate, today, weekday } from "@/lib/date";
import { createClient } from "@/lib/supabase/server";
import type { EnglishFeeling } from "@/lib/types";

export const metadata = { title: "English · rap-life" };

const FEELINGS: { value: EnglishFeeling; label: string }[] = [
  { value: "susah", label: "hard" },
  { value: "oke", label: "okay" },
  { value: "lancar", label: "smooth" },
];

const FEELING_LABEL: Record<EnglishFeeling, string> = { susah: "hard", oke: "okay", lancar: "smooth" };

export default async function EnglishPage({ searchParams }: { searchParams: Promise<{ lesson?: string }> }) {
  const { lesson } = await searchParams;
  const pick = lesson ? Number(lesson) : null;
  const supabase = await createClient();
  const date = today();
  const [settings, en] = await Promise.all([getSettings(supabase), getEnglish(supabase, date, Number.isInteger(pick) ? pick : null)]);

  if (!en.ok) {
    return (
      <>
        <PageHeader mascot="owl" kicker="30 menit tiap malam" title="English" />
        <section className="card">
          <p className="font-semibold">Tabel English belum ada.</p>
          <p className="text-sm text-neutral-500">Jalanin migration 20270102000000_english.sql di Supabase dulu.</p>
        </section>
      </>
    );
  }

  const daily = settings?.english_daily_minutes || 30;
  const todayMinutes = en.todayLogs.reduce((s, l) => s + l.minutes, 0);
  const goalDays = settings?.english_goal_date ? daysBetween(date, settings.english_goal_date) : null;
  const cur = en.current;
  const learnedCur = cur ? en.learned.has(cur.day_no) : false;
  const prev = cur ? en.lessons.find((l) => l.day_no === cur.day_no - 1) : undefined;
  const nextL = cur ? en.lessons.find((l) => l.day_no === cur.day_no + 1) : undefined;
  const curWords = cur ? (en.wordsByLesson.get(cur.day_no) ?? []) : [];
  // Hari Minggu: review mingguan, kecuali lagi buka pelajaran tertentu.
  const review = en.isSunday && pick == null;
  const reviewPrompt = en.weekLessons.length
    ? `Sunday review. This week I learned: ${en.weekLessons.map((l) => l.title).join(", ")}${
        en.weekWords.length ? `, and these words: ${en.weekWords.map((w) => w.word).join(", ")}` : ""
      }. Quiz me on each one, then let's talk using all of them.`
    : "Sunday review. Quiz me on the patterns I learned before, then let's talk using them.";

  return (
    <>
      <PageHeader mascot="owl" kicker="30 menit tiap malam" title="English" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Streak */}
        <section className="card-dark space-y-3 lg:col-span-2">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">Streak</p>
              <p className="mt-1 text-5xl font-black leading-none">
                {en.streak}
                <span className="ml-1 text-lg text-neutral-500">{en.streak === 1 ? "day" : "days"}</span>
              </p>
              <p className="mt-2 text-sm text-neutral-300">
                {en.doneToday
                  ? todayMinutes >= daily
                    ? "Done for today. Nice work!"
                    : `${todayMinutes} of ${daily} minutes today. Almost there.`
                  : en.streak > 0
                    ? "Practice tonight to keep the streak going."
                    : "Start tonight: 15 minutes of grammar, then 15 minutes of talking."}
              </p>
            </div>
            <Mascot name="owl" size={72} />
          </div>
          <div>
            <div className="flex justify-between gap-1" aria-label="Latihan 14 hari terakhir">
              {en.strip.map((d) => (
                <div key={d.date} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                  <span
                    title={`${prettyDate(d.date)}: ${d.minutes} menit`}
                    className={`block aspect-square w-full max-w-7 rounded-lg border-2 ${
                      d.minutes >= daily
                        ? "border-white bg-white"
                        : d.minutes > 0
                          ? "stripes border-white"
                          : d.date === date
                            ? "border-dashed border-white"
                            : "border-neutral-600"
                    }`}
                  />
                  <span className={`text-[9px] font-bold ${d.date === date ? "text-white" : "text-neutral-500"}`}>
                    {HARI_PENDEK[weekday(d.date)]}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl border-2 border-neutral-700 py-2">
              <p className="text-xl font-black">{en.weekMinutes}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">min this week</p>
            </div>
            <div className="rounded-2xl border-2 border-neutral-700 py-2">
              <p className="text-xl font-black">{en.best}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">best streak</p>
            </div>
            <div className="rounded-2xl border-2 border-neutral-700 py-2">
              <p className="text-xl font-black">
                {en.learned.size}
                <span className="text-neutral-500">/{en.lessons.length}</span>
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">lessons</p>
            </div>
          </div>
        </section>

        {/* Target */}
        <section className="card-soft space-y-2">
          <h2 className="section-title">
            <Mascot name="fox" size={32} /> Goal
          </h2>
          {settings?.english_goal ? (
            <>
              <p className="font-semibold">{settings.english_goal}</p>
              {goalDays != null && settings.english_goal_date && (
                <p className="text-sm text-neutral-600">
                  {goalDays > 0
                    ? `${goalDays} days left · ${prettyDate(settings.english_goal_date, true)}`
                    : goalDays === 0
                      ? "Today is the day. You got this!"
                      : `Was on ${prettyDate(settings.english_goal_date, true)}`}
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-neutral-600">No goal yet. Set one below, for example a 2-minute answer without notes.</p>
          )}
          <Progress value={en.learned.size} max={en.lessons.length || 1} />
          <details>
            <summary className="cursor-pointer text-xs font-bold text-neutral-500">edit goal</summary>
            <form action={saveEnglishGoal} className="mt-2 space-y-2">
              <input name="english_goal" defaultValue={settings?.english_goal ?? ""} placeholder="my goal" className="field" />
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="label">Date</span>
                  <input name="english_goal_date" type="date" defaultValue={settings?.english_goal_date ?? ""} className="field" />
                </label>
                <label className="block">
                  <span className="label">Min / day</span>
                  <input name="english_daily_minutes" type="number" min={1} max={600} defaultValue={daily} className="field" />
                </label>
              </div>
              <SubmitButton className="btn w-full">Save</SubmitButton>
            </form>
          </details>
        </section>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        {/* Review Minggu */}
        {review && (
          <section className="card space-y-3 lg:col-span-2">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-black px-2 py-0.5 text-xs font-black text-white">Sunday</span>
              <span className="chip">no new lesson</span>
            </div>
            <h2 className="text-2xl font-black tracking-tight">Weekly review</h2>
            <div>
              <p className="label">This week&apos;s patterns</p>
              {en.weekLessons.length ? (
                <ul className="flex flex-wrap gap-1.5">
                  {en.weekLessons.map((l) => (
                    <li key={l.day_no}>
                      <Link href={`/english?lesson=${l.day_no}`} className="btn-ghost">
                        {l.day_no}. {l.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-neutral-500">No lessons logged this week. Pick any lesson you learned before from the list below.</p>
              )}
            </div>
            {en.weekWords.length > 0 && (
              <div>
                <p className="label">This week&apos;s words · {en.weekWords.length}</p>
                <ul className="grid gap-1.5 sm:grid-cols-2">
                  {en.weekWords.map((w) => (
                    <li key={`${w.lesson_day}-${w.word}`} className="rounded-2xl border-2 border-black px-3 py-2 text-sm">
                      <span className="font-black">{w.word}</span>
                      <span className="text-neutral-500"> · {w.hint_id ?? w.meaning}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-2xl border-2 border-dashed border-black p-3">
              <p className="label">15 min · review</p>
              <ol className="list-decimal space-y-1 pl-5 text-sm">
                <li>Open each pattern and read the formula again.</li>
                <li>Say one example out loud for each, without reading.</li>
                <li>Write 2 new sentences for each pattern.</li>
                {en.weekWords.length > 0 && <li>Cover the meanings, say what each word means, then use it in one new sentence.</li>}
              </ol>
            </div>
            <div className="card-dark space-y-1 shadow-none">
              <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">15 min · talk with Claude</p>
              <p className="font-semibold">Mix every pattern from this week in one conversation.</p>
              <p className="text-xs text-neutral-400">Open Claude, start a voice chat, and say: &ldquo;{reviewPrompt}&rdquo;</p>
            </div>
          </section>
        )}

        {/* Pelajaran */}
        {cur && !review && (
          <section className="card space-y-3 lg:col-span-2">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-black px-2 py-0.5 text-xs font-black text-white">Lesson {cur.day_no}</span>
              {learnedCur && <span className="chip">learned</span>}
              {!en.isSunday && en.next && cur.day_no === en.next.day_no && !learnedCur && <span className="chip">tonight</span>}
              <div className="ml-auto flex gap-1">
                {prev && (
                  <Link href={`/english?lesson=${prev.day_no}`} className="btn-ghost" aria-label="Pelajaran sebelumnya">
                    ←
                  </Link>
                )}
                {nextL && (
                  <Link href={`/english?lesson=${nextL.day_no}`} className="btn-ghost" aria-label="Pelajaran berikutnya">
                    →
                  </Link>
                )}
              </div>
            </div>

            <h2 className="text-2xl font-black tracking-tight">{cur.title}</h2>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-3">
                <div>
                  <p className="label">15 min · learn the pattern</p>
                  <p className="rounded-2xl border-2 border-black bg-neutral-100 px-3.5 py-2.5 font-mono text-sm font-bold">{cur.formula}</p>
                </div>
                <p>{cur.explain}</p>
                {cur.hint_id && (
                  <details className="text-sm">
                    <summary className="cursor-pointer text-xs font-bold text-neutral-500">Bahasa hint</summary>
                    <p className="mt-1 text-neutral-600">{cur.hint_id}</p>
                  </details>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <p className="label">Examples</p>
                  <ul className="space-y-1.5">
                    {cur.examples.map((e) => (
                      <li key={e} className="flex gap-2 text-sm">
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-black" />
                        <span>{e}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {cur.mistake && (
                  <div>
                    <p className="label">Watch out</p>
                    <p className="text-sm text-neutral-600">{cur.mistake}</p>
                  </div>
                )}
              </div>
            </div>

            {curWords.length > 0 && (
              <div>
                <p className="label">New words · {curWords.length} for work and competitions</p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {curWords.map((w) => (
                    <li key={w.word} className="rounded-2xl border-2 border-black bg-white p-3 shadow-[3px_3px_0_#000]">
                      <p className="font-black">{w.word}</p>
                      <p className="text-sm">{w.meaning}</p>
                      {w.hint_id && <p className="text-xs text-neutral-500">{w.hint_id}</p>}
                      <p className="mt-1 text-sm italic text-neutral-700">&ldquo;{w.example}&rdquo;</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-2xl border-2 border-dashed border-black p-3">
              <p className="label">Your turn</p>
              <ol className="list-decimal space-y-1 pl-5 text-sm">
                <li>Read the examples out loud, twice.</li>
                <li>Fix the &ldquo;watch out&rdquo; sentence without looking.</li>
                <li>
                  Write 3 sentences of your own with this pattern: one about work, one about your business, one about your day
                  {curWords.length ? ". Use at least 3 of the new words." : "."}
                </li>
                <li>Say them out loud without reading.</li>
              </ol>
            </div>

            <div className="card-dark space-y-1 shadow-none">
              <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">15 min · talk with Claude</p>
              <p className="font-semibold">{cur.prompt}</p>
              <p className="text-xs text-neutral-400">
                Open Claude, start a voice chat, and say: &ldquo;Lesson {cur.day_no}, {cur.title}. {cur.prompt}
                {curWords.length ? ` I want to use these words: ${curWords.map((w) => w.word).join(", ")}.` : ""}&rdquo; Use the pattern and the new words. Claude fixes only the big mistakes.
              </p>
            </div>
          </section>
        )}

        {/* Catat latihan */}
        <section className="card space-y-3">
          <h2 className="section-title">
            <Mascot name="bear" size={32} /> Log practice
            {en.doneToday && <span className="chip ml-auto">{todayMinutes} min today</span>}
          </h2>
          <form action={logEnglish} className="space-y-3">
            <input type="hidden" name="practiced_on" value={date} />
            <label className="block">
              <span className="label">Lesson</span>
              <select name="lesson_day" defaultValue={review ? "" : (cur?.day_no ?? "")} className="field">
                <option value="">{review ? "weekly review" : "free talk"}</option>
                {en.lessons.map((l) => (
                  <option key={l.day_no} value={l.day_no}>
                    {l.day_no}. {l.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">Minutes</span>
              <input name="minutes" type="number" min={1} max={600} defaultValue={daily} className="field" required />
            </label>
            <div>
              <span className="label">How did it feel?</span>
              <div className="flex gap-1.5">
                {FEELINGS.map((f) => (
                  <label key={f.value} className="flex-1 cursor-pointer">
                    <input type="radio" name="feeling" value={f.value} defaultChecked={f.value === "oke"} className="peer sr-only" />
                    <span className="block rounded-full border-2 border-black py-1.5 text-center text-xs font-bold peer-checked:bg-black peer-checked:text-white">
                      {f.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="label">Notes</span>
              <textarea
                name="notes"
                rows={3}
                placeholder="new words, mistakes Claude fixed, what to repeat"
                className="field resize-y"
              />
            </label>
            <SubmitButton className="btn w-full">Save practice</SubmitButton>
          </form>
        </section>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        {/* Jalur pelajaran */}
        <section className="card space-y-3">
          <h2 className="section-title">
            <Mascot name="penguin" size={32} /> All lessons
            <span className="chip ml-auto">
              {en.learned.size}/{en.lessons.length}
            </span>
          </h2>
          <ol className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {en.lessons.map((l) => {
              const done = en.learned.has(l.day_no);
              const active = cur?.day_no === l.day_no;
              return (
                <li key={l.day_no}>
                  <Link
                    href={`/english?lesson=${l.day_no}`}
                    className={`flex items-center gap-2 rounded-2xl border-2 px-2.5 py-1.5 text-sm font-semibold transition ${
                      active
                        ? "border-black bg-black text-white"
                        : done
                          ? "border-black bg-neutral-200"
                          : "border-neutral-300 hover:border-black"
                    }`}
                  >
                    <span
                      className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-[10px] font-black ${
                        active ? "border-white" : "border-black"
                      } ${done && !active ? "bg-black text-white" : ""}`}
                    >
                      {done ? "✓" : l.day_no}
                    </span>
                    <span className="min-w-0 truncate">{l.title}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Riwayat */}
        <section className="card space-y-2">
          <h2 className="section-title">
            <Mascot name="hamster" size={32} /> History
            <span className="chip ml-auto">{en.sessions} sessions · {en.totalMinutes} min</span>
          </h2>
          {en.logs.length ? (
            <ul className="space-y-2">
              {en.logs.slice(0, 15).map((l) => {
                const lessonName = l.lesson_day != null ? en.lessons.find((x) => x.day_no === l.lesson_day)?.title : null;
                return (
                  <li key={l.id} className="flex items-start gap-2 rounded-2xl border-2 border-black px-3 py-2">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">
                        {prettyDate(l.practiced_on, true)} · {l.minutes} min
                        {l.feeling ? ` · ${FEELING_LABEL[l.feeling]}` : ""}
                      </span>
                      <span className="block text-xs text-neutral-500">{lessonName ?? "free talk"}</span>
                      {l.notes && <span className="mt-1 block whitespace-pre-line text-xs text-neutral-700">{l.notes}</span>}
                    </span>
                    <form action={deleteEnglishLog.bind(null, l.id)}>
                      <button className="btn-x" aria-label="Hapus">
                        ×
                      </button>
                    </form>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-neutral-500">No practice yet. Your first session shows up here.</p>
          )}
        </section>
      </div>
    </>
  );
}
