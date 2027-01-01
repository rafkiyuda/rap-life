import { addDays, hhmm, weekday } from "./date";
import { routineTimesFor } from "./data";
import type { Exercise, MealSlot, ScheduleItem, SkincareStep, Todo } from "./types";

/**
 * Aturan pengingat, dipisah dari database biar gampang dites.
 * Satu jadwal dianggap "kelewat" kalau jamnya + jeda (menit) udah lewat tapi belum dicentang.
 * Yang lewat lebih dari WINDOW_MS dari waktu ingetnya nggak dikirim lagi
 * (misal pas baru nyalain notifikasi, nggak kebanjiran pengingat kemarin).
 */
export const WINDOW_MS = 3 * 60 * 60 * 1000;

export type ReminderData = {
  meals: Pick<MealSlot, "id" | "name" | "slot_time">[];
  mealChecks: { slot_id: string; checked_on: string }[];
  steps: Pick<SkincareStep, "id" | "routine" | "days">[];
  skinChecks: { step_id: string; checked_on: string }[];
  schedule: ScheduleItem[];
  exercises: Pick<Exercise, "id" | "days">[];
  workoutLogs: { exercise_id: string; done_on: string }[];
  weighIns: { logged_on: string }[];
  todos: Pick<Todo, "id" | "title" | "due_date" | "due_time" | "done">[];
};

export type DueReminder = {
  key: string;
  date: string;
  label: string;
  /** Keterangan pendek, misal "jam 09.00" atau "1/3 langkah". */
  detail: string;
  /** Waktu pengingat seharusnya dikirim (epoch ms). */
  fireAt: number;
};

/** Tanggal YYYY-MM-DD di zona waktu tz buat waktu epoch ms. */
export function dateInTz(ms: number, tz: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(ms),
  );
}

/** Epoch ms buat jam dinding `time` (HH:MM[:SS]) di tanggal `date` pada zona waktu tz. */
export function zonedMs(date: string, time: string, tz: string): number {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const wall = Date.UTC(y, m - 1, d, hh, mm);
  // Selisih zona waktu di sekitar jam itu (cukup buat zona tanpa/ada DST).
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(wall));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asLocal = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return wall - (asLocal - wall);
}

/** Semua jadwal yang udah waktunya diingetin (belum difilter yang udah pernah dikirim). */
export function findDue(data: ReminderData, nowMs: number, delayMin: number, tz: string): DueReminder[] {
  const today = dateInTz(nowMs, tz);
  const dates = [addDays(today, -1), today];
  const delay = delayMin * 60 * 1000;
  const out: DueReminder[] = [];

  const push = (key: string, date: string, time: string | null, label: string, detail: string) => {
    if (!time) return;
    const fireAt = zonedMs(date, time, tz) + delay;
    if (fireAt <= nowMs && nowMs - fireAt < WINDOW_MS) out.push({ key, date, label, detail, fireAt });
  };

  for (const date of dates) {
    const dow = weekday(date);

    // Makan
    const mealDone = new Set(data.mealChecks.filter((c) => c.checked_on === date).map((c) => c.slot_id));
    for (const m of data.meals) {
      if (!mealDone.has(m.id)) push(`meal:${m.id}`, date, m.slot_time, m.name, `jam ${hhmm(m.slot_time)}`);
    }

    // Skincare pagi / malam: diingetin kalau masih ada langkah yang belum dicentang
    const times = routineTimesFor(data.schedule, dow);
    const skinDone = new Set(data.skinChecks.filter((c) => c.checked_on === date).map((c) => c.step_id));
    for (const r of ["pagi", "malam"] as const) {
      const steps = data.steps.filter((s) => s.routine === r && s.days.includes(dow));
      const done = steps.filter((s) => skinDone.has(s.id)).length;
      if (steps.length && done < steps.length) {
        push(`skincare:${r}`, date, times[r], `Skincare ${r}`, `${done}/${steps.length} langkah`);
      }
    }

    // Latihan: diingetin setelah jam selesai (atau jam mulai kalau nggak ada jam selesai)
    const exToday = data.exercises.filter((e) => e.days.includes(dow));
    const exDone = new Set(data.workoutLogs.filter((l) => l.done_on === date).map((l) => l.exercise_id));
    const exCount = exToday.filter((e) => exDone.has(e.id)).length;
    const weighed = data.weighIns.some((w) => w.logged_on === date);
    for (const it of data.schedule) {
      if (it.active === false || !it.days.includes(dow) || !it.start_time) continue;
      if (it.kind === "latihan" && exToday.length && exCount < exToday.length) {
        push(`latihan:${it.id}`, date, it.end_time ?? it.start_time, it.title, `${exCount}/${exToday.length} gerakan`);
      }
      if (it.kind === "timbang" && !weighed) {
        push(`timbang:${it.id}`, date, it.start_time, it.title, `jam ${hhmm(it.start_time)}`);
      }
    }

    // To-do yang punya tanggal dan jam
    for (const t of data.todos) {
      if (!t.done && t.due_date === date && t.due_time) {
        push(`todo:${t.id}`, date, t.due_time, t.title, `jam ${hhmm(t.due_time)}`);
      }
    }
  }

  return out.sort((a, b) => a.fireAt - b.fireAt);
}

/** Satu notifikasi buat semua yang kelewat di satu putaran. */
export function reminderMessage(items: DueReminder[]): { title: string; body: string } {
  if (items.length === 1) {
    const it = items[0];
    return {
      title: `Belum dicentang: ${it.label}`,
      body: `${it.detail.charAt(0).toUpperCase()}${it.detail.slice(1)}. Kalau udah, centang di rap-life ya.`,
    };
  }
  const shown = items.slice(0, 4).map((it) => `• ${it.label} (${it.detail})`);
  if (items.length > 4) shown.push(`• ${items.length - 4} lagi`);
  return { title: `${items.length} hal belum dicentang`, body: shown.join("\n") };
}
