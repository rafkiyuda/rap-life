import { addDays } from "./date";
import { createAdminClient } from "./supabase/admin";
import { sendPush, pushConfigured, type PushSub } from "./push";
import { dateInTz, findDue, reminderMessage, type ReminderData } from "./reminder-rules";
import { TZ } from "./date";
import type { ScheduleItem } from "./types";

type RunResult = { ok: boolean; error?: string; users: number; sent: number; items: number; removed: number };

/**
 * Satu putaran pengingat (dipanggil pg_cron tiap 5 menit lewat /api/reminders).
 * Jalan pakai service role karena nggak ada user yang login di sini.
 */
export async function runReminders(nowMs = Date.now()): Promise<RunResult> {
  const result: RunResult = { ok: true, users: 0, sent: 0, items: 0, removed: 0 };
  const db = createAdminClient();
  if (!db) return { ...result, ok: false, error: "SUPABASE_SERVICE_ROLE_KEY belum diisi" };
  if (!pushConfigured()) return { ...result, ok: false, error: "VAPID belum diatur" };

  const { data: subsData, error: subsError } = await db.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth");
  if (subsError) return { ...result, ok: false, error: subsError.message };
  const subs = (subsData ?? []) as (PushSub & { id: string; user_id: string })[];
  const userIds = [...new Set(subs.map((s) => s.user_id))];
  if (!userIds.length) return result;

  const { data: settingsRows } = await db
    .from("settings")
    .select("user_id, reminders_on, reminder_delay_min")
    .in("user_id", userIds);

  const today = dateInTz(nowMs, TZ);
  const dates = [addDays(today, -1), today];

  for (const s of settingsRows ?? []) {
    if (s.reminders_on === false) continue;
    const uid = s.user_id as string;
    result.users++;

    const [meals, mealChecks, steps, skinChecks, schedule, exercises, workoutLogs, weighIns, todos] = await Promise.all([
      db.from("meal_slots").select("id, name, slot_time").eq("user_id", uid).eq("active", true),
      db.from("meal_checks").select("slot_id, checked_on").eq("user_id", uid).in("checked_on", dates),
      db.from("skincare_steps").select("id, routine, days").eq("user_id", uid).eq("active", true),
      db.from("skincare_checks").select("step_id, checked_on").eq("user_id", uid).in("checked_on", dates),
      db.from("schedule_items").select("*").eq("user_id", uid).eq("active", true),
      db.from("exercises").select("id, days").eq("user_id", uid).eq("active", true),
      db.from("workout_logs").select("exercise_id, done_on").eq("user_id", uid).in("done_on", dates),
      db.from("weight_logs").select("logged_on").eq("user_id", uid).in("logged_on", dates),
      db.from("todos").select("id, title, due_date, due_time, done").eq("user_id", uid).eq("done", false).in("due_date", dates),
    ]);

    const data: ReminderData = {
      meals: meals.data ?? [],
      mealChecks: mealChecks.data ?? [],
      steps: steps.data ?? [],
      skinChecks: skinChecks.data ?? [],
      schedule: (schedule.data as ScheduleItem[] | null) ?? [],
      exercises: exercises.data ?? [],
      workoutLogs: workoutLogs.data ?? [],
      weighIns: weighIns.data ?? [],
      // Kalau tabel to-do belum ada, anggap kosong.
      todos: todos.error ? [] : (todos.data ?? []),
    };

    const due = findDue(data, nowMs, s.reminder_delay_min ?? 30, TZ);
    if (!due.length) continue;

    // Catat dulu. Yang udah pernah dicatat nggak balik lagi, jadi tiap jadwal cuma diingetin sekali.
    const { data: fresh, error: logError } = await db
      .from("reminder_log")
      .upsert(
        due.map((d) => ({ user_id: uid, item_key: d.key, for_date: d.date })),
        { onConflict: "user_id,item_key,for_date", ignoreDuplicates: true },
      )
      .select("id, item_key, for_date");
    if (logError) {
      result.ok = false;
      result.error = logError.message;
      continue;
    }
    const freshKeys = new Set((fresh ?? []).map((f) => `${f.item_key}@${f.for_date}`));
    const items = due.filter((d) => freshKeys.has(`${d.key}@${d.date}`));
    if (!items.length) continue;

    const msg = reminderMessage(items);
    let delivered = 0;
    for (const sub of subs.filter((x) => x.user_id === uid)) {
      const r = await sendPush(sub, { ...msg, url: "/", tag: "rap-life-pengingat" });
      if (r.ok) delivered++;
      else if (r.gone) {
        await db.from("push_subscriptions").delete().eq("id", sub.id);
        result.removed++;
      }
    }

    if (delivered) {
      result.sent += delivered;
      result.items += items.length;
    } else {
      // Nggak ada HP yang kebagian: hapus catatannya biar dicoba lagi di putaran berikutnya.
      await db.from("reminder_log").delete().in("id", (fresh ?? []).map((f) => f.id));
    }
  }

  return result;
}
