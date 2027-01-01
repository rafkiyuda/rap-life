import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, weekday } from "./date";
import type { EnglishLesson, EnglishLog, EnglishWord } from "./types";

type DB = SupabaseClient;

/** Berapa hari berturut-turut latihan, dihitung mundur dari hari ini (atau kemarin kalau hari ini belum). */
export function streakFrom(days: Set<string>, date: string): number {
  let d = days.has(date) ? date : addDays(date, -1);
  let n = 0;
  while (days.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Streak terpanjang yang pernah ada. */
export function bestStreak(days: Set<string>): number {
  let best = 0;
  for (const d of days) {
    if (days.has(addDays(d, -1))) continue; // bukan awal rentetan
    let n = 0;
    let x = d;
    while (days.has(x)) {
      n++;
      x = addDays(x, 1);
    }
    best = Math.max(best, n);
  }
  return best;
}

/** Semua data halaman English: pelajaran, catatan, streak, dan pelajaran yang lagi dibahas. */
export async function getEnglish(supabase: DB, date: string, pick?: number | null) {
  const [lessonsRes, logsRes, wordsRes] = await Promise.all([
    supabase.from("english_lessons").select("*").order("day_no"),
    supabase
      .from("english_logs")
      .select("id, practiced_on, lesson_day, minutes, feeling, notes, created_at")
      .order("practiced_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(500),
    // Kosakata (migration kedua). Kalau tabelnya belum ada, halaman tetap jalan tanpa kata.
    supabase.from("english_words").select("*").order("lesson_day").order("sort"),
  ]);

  const ok = !lessonsRes.error && !logsRes.error;
  const lessons = (lessonsRes.data as EnglishLesson[] | null) ?? [];
  const logs = (logsRes.data as EnglishLog[] | null) ?? [];
  const words = wordsRes.error ? [] : ((wordsRes.data as EnglishWord[] | null) ?? []);
  const wordsByLesson = new Map<number, EnglishWord[]>();
  for (const w of words) wordsByLesson.set(w.lesson_day, [...(wordsByLesson.get(w.lesson_day) ?? []), w]);

  const days = new Set(logs.map((l) => l.practiced_on));
  const learned = new Set(logs.map((l) => l.lesson_day).filter((x): x is number => x != null));
  const todayLogs = logs.filter((l) => l.practiced_on === date);
  const weekStart = addDays(date, -6);
  const weekMinutes = logs.filter((l) => l.practiced_on >= weekStart && l.practiced_on <= date).reduce((s, l) => s + l.minutes, 0);
  const totalMinutes = logs.reduce((s, l) => s + l.minutes, 0);

  // Pelajaran yang tampil: pilihan sendiri, atau yang dipelajari hari ini, atau yang pertama belum dipelajari.
  const byDay = new Map(lessons.map((l) => [l.day_no, l]));
  const todayLesson = todayLogs.find((l) => l.lesson_day != null)?.lesson_day ?? null;
  const next = lessons.find((l) => !learned.has(l.day_no)) ?? null;
  const current =
    (pick != null ? byDay.get(pick) : undefined) ??
    (todayLesson != null ? byDay.get(todayLesson) : undefined) ??
    next ??
    lessons[lessons.length - 1] ??
    null;

  // 14 hari terakhir buat deretan titik.
  const strip = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(date, i - 13);
    return { date: d, minutes: logs.filter((l) => l.practiced_on === d).reduce((s, l) => s + l.minutes, 0) };
  });

  // Minggu = review mingguan: pelajaran yang dipelajari 6 hari terakhir, tanpa pelajaran baru.
  const weekDays = new Set(
    logs.filter((l) => l.practiced_on >= weekStart && l.practiced_on < date && l.lesson_day != null).map((l) => l.lesson_day as number),
  );
  const weekLessons = lessons.filter((l) => weekDays.has(l.day_no));
  const weekWords = weekLessons.flatMap((l) => wordsByLesson.get(l.day_no) ?? []);

  return {
    ok,
    isSunday: weekday(date) === 0,
    weekLessons,
    weekWords,
    wordsByLesson,
    lessons,
    logs,
    learned,
    todayLogs,
    doneToday: todayLogs.length > 0,
    streak: streakFrom(days, date),
    best: bestStreak(days),
    weekMinutes,
    totalMinutes,
    sessions: logs.length,
    current,
    next,
    strip,
  };
}
