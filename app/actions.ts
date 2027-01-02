"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, requireUser } from "@/lib/supabase/server";
import { parseAmount, parseDecimal } from "@/lib/format";
import { monthStart, today } from "@/lib/date";

function str(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  if (v == null) return null;
  const s = String(v).trim();
  return s ? s : null;
}

function days(fd: FormData): number[] {
  return fd
    .getAll("days")
    .map((d) => Number(d))
    .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
    .sort();
}

function refresh() {
  revalidatePath("/", "layout");
}

// ---------- checklist harian ----------

async function toggle(table: string, column: string, id: string, dateCol: string, date: string) {
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from(table)
    .select("id")
    .eq(column, id)
    .eq(dateCol, date)
    .maybeSingle();
  if (data) await supabase.from(table).delete().eq("id", data.id);
  else await supabase.from(table).insert({ [column]: id, [dateCol]: date } as Record<string, string>);
  refresh();
}

export async function toggleMeal(slotId: string, date: string) {
  await toggle("meal_checks", "slot_id", slotId, "checked_on", date);
}

export async function toggleExercise(exerciseId: string, date: string) {
  await toggle("workout_logs", "exercise_id", exerciseId, "done_on", date);
}

export async function toggleSkincare(stepId: string, date: string) {
  await toggle("skincare_checks", "step_id", stepId, "checked_on", date);
}

// ---------- berat badan ----------

export async function addWeight(fd: FormData) {
  const { supabase } = await requireUser();
  const weight = parseDecimal(fd.get("weight_kg"));
  if (!weight || weight <= 0) return;
  await supabase
    .from("weight_logs")
    .upsert(
      { logged_on: str(fd, "logged_on") ?? today(), weight_kg: weight, note: str(fd, "note") },
      { onConflict: "user_id,logged_on" },
    );
  refresh();
}

export async function deleteWeight(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("weight_logs").delete().eq("id", id);
  refresh();
}

// ---------- budget ----------

export async function addTransaction(fd: FormData) {
  const { supabase } = await requireUser();
  const amount = parseAmount(fd.get("amount"));
  const category_id = str(fd, "category_id");
  if (!amount || !category_id) return;
  await supabase.from("transactions").insert({
    category_id,
    amount,
    occurred_on: str(fd, "occurred_on") ?? today(),
    note: str(fd, "note"),
  });
  refresh();
}

export async function deleteTransaction(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("transactions").delete().eq("id", id);
  refresh();
}

export async function saveCategoryBudget(fd: FormData) {
  const { supabase } = await requireUser();
  const id = str(fd, "id");
  if (!id) return;
  const amount = parseAmount(fd.get("amount"));
  const month = str(fd, "month");
  if (month && fd.get("scope") === "month") {
    const m = monthStart(month);
    if (amount == null) await supabase.from("budget_overrides").delete().eq("category_id", id).eq("month", m);
    else
      await supabase
        .from("budget_overrides")
        .upsert({ category_id: id, month: m, amount }, { onConflict: "category_id,month" });
  } else {
    await supabase.from("budget_categories").update({ monthly_budget: amount }).eq("id", id);
  }
  refresh();
}

export async function addCategory(fd: FormData) {
  const { supabase } = await requireUser();
  const name = str(fd, "name");
  if (!name) return;
  const kind = fd.get("kind") === "pemasukan" ? "pemasukan" : "pengeluaran";
  await supabase
    .from("budget_categories")
    .insert({ name, kind, monthly_budget: parseAmount(fd.get("monthly_budget")), sort: 100 });
  refresh();
}

export async function archiveCategory(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("budget_categories").update({ active: false }).eq("id", id);
  refresh();
}

// ---------- skincare ----------

export async function addSkincareStep(fd: FormData) {
  const { supabase } = await requireUser();
  const name = str(fd, "name");
  if (!name) return;
  const routine = fd.get("routine") === "malam" ? "malam" : "pagi";
  const d = days(fd);
  await supabase.from("skincare_steps").insert({
    name,
    routine,
    product_id: str(fd, "product_id"),
    days: d.length ? d : [0, 1, 2, 3, 4, 5, 6],
    sort: Number(str(fd, "sort") ?? 50),
  });
  refresh();
}

export async function deleteSkincareStep(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("skincare_steps").delete().eq("id", id);
  refresh();
}

export async function addProduct(fd: FormData) {
  const { supabase } = await requireUser();
  const name = str(fd, "name");
  if (!name) return;
  await supabase.from("skincare_products").insert({
    name,
    brand: str(fd, "brand"),
    category: str(fd, "category"),
    opened_on: str(fd, "opened_on"),
    notes: str(fd, "notes"),
  });
  refresh();
}

export async function toggleProductActive(id: string, active: boolean) {
  const { supabase } = await requireUser();
  await supabase.from("skincare_products").update({ active: !active }).eq("id", id);
  refresh();
}

export async function deleteProduct(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("skincare_products").delete().eq("id", id);
  refresh();
}

// ---------- pengaturan ----------

export async function saveSettings(fd: FormData) {
  const { supabase, user } = await requireUser();
  await supabase.from("settings").upsert({
    user_id: user.id,
    display_name: str(fd, "display_name"),
    height_cm: parseDecimal(fd.get("height_cm")),
    start_weight_kg: parseDecimal(fd.get("start_weight_kg")),
    target_weight_kg: parseDecimal(fd.get("target_weight_kg")),
    target_date: str(fd, "target_date"),
    monthly_income: parseAmount(fd.get("monthly_income")),
    updated_at: new Date().toISOString(),
  });
  refresh();
}

export async function addMealSlot(fd: FormData) {
  const { supabase } = await requireUser();
  const name = str(fd, "name");
  if (!name) return;
  await supabase.from("meal_slots").insert({ name, slot_time: str(fd, "slot_time"), sort: 50 });
  refresh();
}

export async function archiveMealSlot(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("meal_slots").update({ active: false }).eq("id", id);
  refresh();
}

export async function addExercise(fd: FormData) {
  const { supabase } = await requireUser();
  const name = str(fd, "name");
  if (!name) return;
  const d = days(fd);
  await supabase.from("exercises").insert({
    name,
    sets: parseDecimal(fd.get("sets")),
    reps: str(fd, "reps"),
    days: d.length ? d : [1, 3, 6],
    phase: fd.get("phase") === "gym" ? "gym" : "rumah",
    sort: 50,
  });
  refresh();
}

export async function archiveExercise(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("exercises").update({ active: false }).eq("id", id);
  refresh();
}

export async function addScheduleItem(fd: FormData) {
  const { supabase } = await requireUser();
  const title = str(fd, "title");
  if (!title) return;
  const kinds = ["latihan", "timbang", "skincare", "makan", "lain"];
  const kind = kinds.includes(String(fd.get("kind"))) ? String(fd.get("kind")) : "lain";
  const d = days(fd);
  await supabase.from("schedule_items").insert({
    title,
    kind,
    days: d.length ? d : [0, 1, 2, 3, 4, 5, 6],
    start_time: str(fd, "start_time"),
    end_time: str(fd, "end_time"),
    notes: str(fd, "notes"),
  });
  refresh();
}

/** Atur jam rutinitas skincare buat hari-hari tertentu. Hari yang sama di baris lama dicopot biar nggak dobel. */
export async function setRoutineTime(fd: FormData) {
  const { supabase } = await requireUser();
  const routine = String(fd.get("routine"));
  const start_time = str(fd, "start_time");
  if (!["pagi", "malam"].includes(routine) || !start_time) return;
  const picked = days(fd);
  const d = picked.length ? picked : [0, 1, 2, 3, 4, 5, 6];

  const { data: old } = await supabase
    .from("schedule_items")
    .select("id, days")
    .eq("active", true)
    .eq("kind", "skincare")
    .eq("routine", routine);
  for (const row of (old ?? []) as { id: string; days: number[] }[]) {
    const rest = row.days.filter((x) => !d.includes(x));
    if (rest.length === row.days.length) continue;
    if (rest.length) await supabase.from("schedule_items").update({ days: rest }).eq("id", row.id);
    else await supabase.from("schedule_items").update({ active: false }).eq("id", row.id);
  }

  await supabase.from("schedule_items").insert({
    title: `Skincare ${routine}`,
    kind: "skincare",
    routine,
    days: d,
    start_time,
  });
  refresh();
}

export async function archiveScheduleItem(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("schedule_items").update({ active: false }).eq("id", id);
  refresh();
}

// ---------- lomba & acara ----------

export async function addCompetition(fd: FormData) {
  const { supabase } = await requireUser();
  const name = str(fd, "name");
  const short = str(fd, "short_name");
  if (!name || !short) return;
  const slug =
    short.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString(36);
  await supabase.from("competitions").insert({
    name,
    short_name: short.slice(0, 8),
    slug,
    organizer: str(fd, "organizer"),
    category: str(fd, "category"),
    notes: str(fd, "notes"),
  });
  refresh();
}

export async function setCompetitionStatus(id: string, status: "active" | "done" | "dropped") {
  const { supabase } = await requireUser();
  await supabase.from("competitions").update({ status }).eq("id", id);
  refresh();
}

export async function addStage(fd: FormData) {
  const { supabase } = await requireUser();
  const competition_id = str(fd, "competition_id");
  const label = str(fd, "label");
  const date = str(fd, "date");
  if (!competition_id || !label || !date) return;
  const end = str(fd, "end_date");
  const note = str(fd, "note");
  await supabase.from("competition_stages").insert({
    ...(note ? { note } : {}),
    competition_id,
    label,
    date,
    end_date: end && end > date ? end : null,
    start_time: str(fd, "start_time"),
    end_time: str(fd, "end_time"),
    location: str(fd, "location"),
  });
  refresh();
}

export async function toggleStageDone(id: string, done: boolean) {
  const { supabase } = await requireUser();
  await supabase.from("competition_stages").update({ done: !done }).eq("id", id);
  refresh();
}

export async function deleteStage(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("competition_stages").delete().eq("id", id);
  refresh();
}

export async function addEvent(fd: FormData) {
  const { supabase } = await requireUser();
  const title = str(fd, "title");
  const date = str(fd, "date");
  if (!title || !date) return;
  const kinds = ["meeting", "kelas", "pribadi", "lain"];
  const kind = kinds.includes(String(fd.get("kind"))) ? String(fd.get("kind")) : "meeting";
  const end = str(fd, "end_date");
  await supabase.from("events").insert({
    title,
    kind,
    date,
    end_date: end && end > date ? end : null,
    start_time: str(fd, "start_time"),
    end_time: str(fd, "end_time"),
    location: str(fd, "location"),
    competition_id: str(fd, "competition_id"),
  });
  refresh();
}

export async function deleteEvent(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("events").delete().eq("id", id);
  refresh();
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

// ---------- to-do ----------

export async function addTodo(fd: FormData) {
  const { supabase } = await requireUser();
  const title = str(fd, "title");
  if (!title) return;
  const due_date = str(fd, "due_date");
  const tag = str(fd, "tag");
  await supabase.from("todos").insert({
    title,
    ...(tag ? { tag } : {}),
    notes: str(fd, "notes"),
    due_date,
    due_time: due_date ? str(fd, "due_time") : null,
  });
  refresh();
}

export async function updateTodo(id: string, fd: FormData) {
  const { supabase } = await requireUser();
  const title = str(fd, "title");
  if (!title) return;
  const due_date = str(fd, "due_date");
  await supabase
    .from("todos")
    .update({
      title,
      tag: str(fd, "tag"),
      notes: str(fd, "notes"),
      due_date,
      due_time: due_date ? str(fd, "due_time") : null,
    })
    .eq("id", id);
  refresh();
}

export async function toggleTodo(id: string, done: boolean) {
  const { supabase } = await requireUser();
  await supabase
    .from("todos")
    .update({ done: !done, done_at: done ? null : new Date().toISOString() })
    .eq("id", id);
  refresh();
}

export async function deleteTodo(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("todos").delete().eq("id", id);
  refresh();
}

// ---------- English ----------

export async function logEnglish(fd: FormData) {
  const { supabase } = await requireUser();
  const minutes = Math.round(Number(str(fd, "minutes") ?? 30));
  if (!Number.isFinite(minutes) || minutes <= 0 || minutes > 600) return;
  const lesson = Number(str(fd, "lesson_day"));
  const feeling = str(fd, "feeling");
  await supabase.from("english_logs").insert({
    practiced_on: str(fd, "practiced_on") ?? today(),
    lesson_day: Number.isInteger(lesson) && lesson > 0 ? lesson : null,
    minutes,
    feeling: feeling === "susah" || feeling === "oke" || feeling === "lancar" ? feeling : null,
    notes: str(fd, "notes"),
  });
  refresh();
}

export async function deleteEnglishLog(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("english_logs").delete().eq("id", id);
  refresh();
}

export async function saveEnglishGoal(fd: FormData) {
  const { supabase, user } = await requireUser();
  const mins = Math.round(Number(str(fd, "english_daily_minutes") ?? 30));
  await supabase
    .from("settings")
    .update({
      english_goal: str(fd, "english_goal"),
      english_goal_date: str(fd, "english_goal_date"),
      english_daily_minutes: Number.isFinite(mins) && mins > 0 && mins <= 600 ? mins : 30,
    })
    .eq("user_id", user.id);
  refresh();
}

// ---------- Konten video ----------

const CONTENT_STATUSES = ["ide", "draft", "rekam", "edit", "tayang"];
const CONTENT_KINDS = ["opini", "seri", "deep-dive", "tutorial", "live", "short"];
const JOURNAL_TAGS = ["ide", "riset", "latihan", "rekam", "evaluasi"];

function httpUrl(s: string | null): string | null {
  if (!s) return null;
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export async function addContentVideo(fd: FormData) {
  const { supabase } = await requireUser();
  const title = str(fd, "title");
  if (!title) return;
  const kind = str(fd, "kind");
  const { data: last } = await supabase.from("content_videos").select("sort").order("sort", { ascending: false }).limit(1).maybeSingle();
  const { data } = await supabase
    .from("content_videos")
    .insert({
      title: title.slice(0, 200),
      kind: kind && CONTENT_KINDS.includes(kind) ? kind : "seri",
      code: str(fd, "code")?.slice(0, 40) ?? null,
      hook: str(fd, "hook"),
      duration: str(fd, "duration")?.slice(0, 40) ?? null,
      status: "ide",
      sort: ((last?.sort as number | undefined) ?? 0) + 10,
    })
    .select("id")
    .single();
  refresh();
  if (data?.id) redirect(`/konten/${data.id}`);
}

export async function setContentStatus(id: string, status: string) {
  if (!CONTENT_STATUSES.includes(status)) return;
  const { supabase } = await requireUser();
  await supabase.from("content_videos").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  refresh();
}

export async function saveContentVideo(id: string, fd: FormData) {
  const { supabase } = await requireUser();
  const title = str(fd, "title");
  if (!title) return;
  const kind = str(fd, "kind");
  const sort = Number(str(fd, "sort"));
  await supabase
    .from("content_videos")
    .update({
      title: title.slice(0, 200),
      kind: kind && CONTENT_KINDS.includes(kind) ? kind : "seri",
      code: str(fd, "code")?.slice(0, 40) ?? null,
      hook: str(fd, "hook"),
      summary: str(fd, "summary"),
      duration: str(fd, "duration")?.slice(0, 40) ?? null,
      extra: str(fd, "extra"),
      publish_on: str(fd, "publish_on"),
      video_url: httpUrl(str(fd, "video_url")),
      ...(Number.isInteger(sort) ? { sort } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  refresh();
}

export async function deleteContentVideo(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("content_videos").delete().eq("id", id);
  refresh();
  redirect("/konten");
}

export async function addContentJournal(videoId: string, fd: FormData) {
  const { supabase } = await requireUser();
  const body = str(fd, "body");
  if (!body) return;
  const tag = str(fd, "tag");
  await supabase.from("content_journal").insert({
    video_id: videoId,
    body: body.slice(0, 20000),
    tag: tag && JOURNAL_TAGS.includes(tag) ? tag : null,
    written_on: str(fd, "written_on") ?? today(),
  });
  refresh();
}

export async function deleteContentJournal(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("content_journal").delete().eq("id", id);
  refresh();
}
