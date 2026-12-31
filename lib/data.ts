import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, monthStart, nextMonthStart, weekday } from "./date";
import { eventTone, stageTone, type Tone } from "./tones";
import { clashDays, clashDetails, covers, getEventsInRange, getStagesInRange, landsOn } from "./lomba";
import type {
  Todo,
  BudgetCategory,
  BudgetOverride,
  Exercise,
  ScheduleItem,
  MealSlot,
  Settings,
  SkincareProduct,
  SkincareStep,
  Transaction,
  WeightLog,
} from "./types";

type DB = SupabaseClient;

/** Pastikan data awal ada (dipanggil sekali per request di layout). */
export async function ensureSeeded(supabase: DB): Promise<Settings | null> {
  const { data } = await supabase.from("settings").select("*").maybeSingle();
  if (data) return data as Settings;
  const { error } = await supabase.rpc("seed_defaults");
  if (error) return null;
  // Jadwal berjam (migration kedua). Kalau tabelnya belum ada, abaikan aja.
  await supabase.rpc("seed_schedule_defaults");
  const again = await supabase.from("settings").select("*").maybeSingle();
  return (again.data as Settings) ?? null;
}

export async function getSettings(supabase: DB) {
  const { data } = await supabase.from("settings").select("*").maybeSingle();
  return (data as Settings) ?? null;
}

export async function getWeights(supabase: DB, limit = 120) {
  const { data } = await supabase
    .from("weight_logs")
    .select("id, logged_on, weight_kg, note")
    .order("logged_on", { ascending: false })
    .limit(limit);
  return ((data as WeightLog[]) ?? []).map((w) => ({ ...w, weight_kg: Number(w.weight_kg) }));
}

export async function getMealDay(supabase: DB, date: string) {
  const [slots, checks] = await Promise.all([
    supabase.from("meal_slots").select("*").eq("active", true).order("sort"),
    supabase.from("meal_checks").select("slot_id").eq("checked_on", date),
  ]);
  const done = new Set((checks.data ?? []).map((c) => c.slot_id as string));
  return ((slots.data as MealSlot[]) ?? []).map((s) => ({ ...s, done: done.has(s.id) }));
}

export async function getWorkoutDay(supabase: DB, date: string) {
  const dow = weekday(date);
  const [ex, logs] = await Promise.all([
    supabase.from("exercises").select("*").eq("active", true).order("sort"),
    supabase.from("workout_logs").select("exercise_id").eq("done_on", date),
  ]);
  const done = new Set((logs.data ?? []).map((l) => l.exercise_id as string));
  const all = (ex.data as Exercise[]) ?? [];
  const todays = all.filter((e) => e.days.includes(dow));
  // Hari latihan berikutnya (setelah hari ini), buat ditampilin pas hari libur.
  const trainingDays = new Set(all.flatMap((e) => e.days));
  let next: string | null = null;
  for (let i = 1; i <= 7 && !next; i++) {
    const d = addDays(date, i);
    if (trainingDays.has(weekday(d))) next = d;
  }
  return { all, today: todays.map((e) => ({ ...e, done: done.has(e.id) })), next };
}

export async function getSkincareDay(supabase: DB, date: string) {
  const dow = weekday(date);
  const [steps, checks, products, routineRows] = await Promise.all([
    supabase.from("skincare_steps").select("*").eq("active", true).order("sort"),
    supabase.from("skincare_checks").select("step_id").eq("checked_on", date),
    supabase.from("skincare_products").select("*").order("created_at"),
    getRoutineTimes(supabase),
  ]);
  const done = new Set((checks.data ?? []).map((c) => c.step_id as string));
  const prods = (products.data as SkincareProduct[]) ?? [];
  const byId = new Map(prods.map((p) => [p.id, p]));
  const all = ((steps.data as SkincareStep[]) ?? []).map((s) => ({
    ...s,
    product: s.product_id ? (byId.get(s.product_id) ?? null) : null,
    done: done.has(s.id),
    today: s.days.includes(dow),
  }));
  return {
    products: prods,
    steps: all,
    pagi: all.filter((s) => s.routine === "pagi" && s.today),
    malam: all.filter((s) => s.routine === "malam" && s.today),
    /** Jam rutinitas hari ini (null kalau belum diatur). */
    times: routineTimesFor(routineRows, dow),
    /** Semua baris jam rutinitas, buat diatur di halaman Skincare. */
    routineRows,
  };
}

export type CategoryRow = BudgetCategory & { budget: number | null; spent: number };

export async function getBudgetMonth(supabase: DB, anyDateInMonth: string) {
  const from = monthStart(anyDateInMonth);
  const to = nextMonthStart(anyDateInMonth);
  const [cats, overrides, txs] = await Promise.all([
    supabase.from("budget_categories").select("*").eq("active", true).order("sort"),
    supabase.from("budget_overrides").select("*").eq("month", from),
    supabase
      .from("transactions")
      .select("id, category_id, amount, occurred_on, note")
      .gte("occurred_on", from)
      .lt("occurred_on", to)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);
  const ov = new Map(((overrides.data as BudgetOverride[]) ?? []).map((o) => [o.category_id, Number(o.amount)]));
  const transactions = ((txs.data as Transaction[]) ?? []).map((t) => ({ ...t, amount: Number(t.amount) }));
  const spentBy = new Map<string, number>();
  for (const t of transactions) spentBy.set(t.category_id, (spentBy.get(t.category_id) ?? 0) + t.amount);

  const categories: CategoryRow[] = ((cats.data as BudgetCategory[]) ?? []).map((c) => ({
    ...c,
    monthly_budget: c.monthly_budget == null ? null : Number(c.monthly_budget),
    budget: ov.has(c.id) ? ov.get(c.id)! : c.monthly_budget == null ? null : Number(c.monthly_budget),
    spent: spentBy.get(c.id) ?? 0,
  }));

  const expenseCats = categories.filter((c) => c.kind === "pengeluaran");
  const income = categories.filter((c) => c.kind === "pemasukan").reduce((a, c) => a + c.spent, 0);
  const spent = expenseCats.reduce((a, c) => a + c.spent, 0);
  const planned = expenseCats.reduce((a, c) => a + (c.budget ?? 0), 0);

  return { month: from, categories, transactions, income, spent, planned };
}

export type CalendarDay = {
  date: string;
  weight: number | null;
  meals: number;
  mealsPlanned: number;
  workouts: number;
  workoutsPlanned: number;
  skincare: number;
  skincarePlanned: number;
  spent: number;
  income: number;
  /** Lomba yang tahapannya jatuh di hari ini (chip pendek, misal "IAF"). */
  lomba: string[];
  /** Ada tahapan lomba yang lagi jalan (rentang) di hari ini. */
  lombaOngoing: boolean;
  clash: string[] | null;
  events: number;
  /** Tanda berwarna buat tiap tahapan lomba dan acara di hari ini. */
  marks: { key: string; short: string; title: string; tone: Tone }[];
};

/** Ringkasan per hari buat satu bulan (ym = YYYY-MM). */
export async function getCalendarMonth(supabase: DB, ym: string) {
  const from = monthStart(ym + "-01");
  const to = nextMonthStart(from);
  // Semua query bulan ini jalan barengan dalam satu putaran.
  const [stagesInMonth, eventsInMonth, todosInMonth, weights, mealChecks, workoutLogs, skinChecks, txs, slots, exercises, steps, cats] = await Promise.all([
    getStagesInRange(supabase, from, to),
    getEventsInRange(supabase, from, to),
    getTodosInRange(supabase, from, to),
    supabase.from("weight_logs").select("logged_on, weight_kg").gte("logged_on", from).lt("logged_on", to),
    supabase.from("meal_checks").select("checked_on").gte("checked_on", from).lt("checked_on", to),
    supabase.from("workout_logs").select("done_on").gte("done_on", from).lt("done_on", to),
    supabase.from("skincare_checks").select("checked_on").gte("checked_on", from).lt("checked_on", to),
    supabase.from("transactions").select("occurred_on, amount, category_id").gte("occurred_on", from).lt("occurred_on", to),
    supabase.from("meal_slots").select("id").eq("active", true),
    supabase.from("exercises").select("days").eq("active", true),
    supabase.from("skincare_steps").select("days").eq("active", true),
    supabase.from("budget_categories").select("id, kind"),
  ]);
  const clashes = clashDays(stagesInMonth);

  const count = (rows: { [k: string]: unknown }[] | null, key: string) => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) m.set(r[key] as string, (m.get(r[key] as string) ?? 0) + 1);
    return m;
  };
  const meals = count(mealChecks.data, "checked_on");
  const workouts = count(workoutLogs.data, "done_on");
  const skin = count(skinChecks.data, "checked_on");
  const weightBy = new Map((weights.data ?? []).map((w) => [w.logged_on as string, Number(w.weight_kg)]));
  const kind = new Map((cats.data ?? []).map((c) => [c.id as string, c.kind as string]));
  const spent = new Map<string, number>();
  const income = new Map<string, number>();
  for (const t of txs.data ?? []) {
    const target = kind.get(t.category_id as string) === "pemasukan" ? income : spent;
    target.set(t.occurred_on as string, (target.get(t.occurred_on as string) ?? 0) + Number(t.amount));
  }
  const mealsPlanned = (slots.data ?? []).length;
  const perDow = (rows: { days: number[] }[] | null) =>
    Array.from({ length: 7 }, (_, d) => (rows ?? []).filter((r) => r.days.includes(d)).length);
  const workoutsPerDow = perDow(exercises.data as { days: number[] }[] | null);
  const skinPerDow = perDow(steps.data as { days: number[] }[] | null);

  const days: CalendarDay[] = [];
  for (let d = from; d < to; d = addDays(d, 1)) {
    const dow = weekday(d);
    days.push({
      date: d,
      weight: weightBy.get(d) ?? null,
      meals: meals.get(d) ?? 0,
      mealsPlanned,
      workouts: workouts.get(d) ?? 0,
      workoutsPlanned: workoutsPerDow[dow],
      skincare: skin.get(d) ?? 0,
      skincarePlanned: skinPerDow[dow],
      spent: spent.get(d) ?? 0,
      income: income.get(d) ?? 0,
      lomba: [...new Set(stagesInMonth.filter((x) => landsOn(x, d)).map((x) => x.comp.short_name))],
      lombaOngoing: stagesInMonth.some((x) => x.end_date && covers(x, d) && !landsOn(x, d)),
      clash: clashes.get(d) ?? null,
      events: eventsInMonth.filter((e) => covers(e, d)).length,
      marks: [
        ...stagesInMonth
          .filter((x) => landsOn(x, d))
          .map((x) => ({ key: "st" + x.id, short: x.comp.short_name, title: `${x.comp.short_name}: ${x.label}`, tone: stageTone(x.label) })),
        ...eventsInMonth
          .filter((e) => covers(e, d))
          .map((e) => ({ key: "ev" + e.id, short: e.title, title: e.title, tone: eventTone(e.kind) })),
        ...todosInMonth
          .filter((t) => t.due_date === d)
          .map((t) => ({ key: "td" + t.id, short: t.title, title: `To-do: ${t.title}${t.done ? " (kelar)" : ""}`, tone: "todo" as Tone })),
      ],
    });
  }
  return days;
}

export type AgendaEntry = {
  key: string;
  time: string | null;
  end: string | null;
  slot: "allday" | "pagi" | "timed" | "malam" | "lain";
  title: string;
  sub?: string | null;
  done: number;
  planned: number;
  kind: "makan" | "latihan" | "timbang" | "skincare" | "lomba" | "acara" | "todo" | "lain";
  badge?: string;
  /** Warna di detail hari; kosong = abu. */
  tone?: Tone;
};

/** Semua kegiatan satu hari, urut jam, plus status kelar/belum. */
export async function getDayAgenda(supabase: DB, date: string) {
  const dow = weekday(date);
  const [meals, workout, skin, schedule, weight, txs, stages, events, todos] = await Promise.all([
    getMealDay(supabase, date),
    getWorkoutDay(supabase, date),
    getSkincareDay(supabase, date),
    supabase.from("schedule_items").select("*").eq("active", true),
    supabase.from("weight_logs").select("weight_kg").eq("logged_on", date).maybeSingle(),
    supabase
      .from("transactions")
      .select("id, amount, note, created_at, budget_categories(name, kind)")
      .eq("occurred_on", date)
      .order("created_at"),
    getStagesInRange(supabase, date, addDays(date, 1)),
    getEventsInRange(supabase, date, addDays(date, 1)),
    getTodosInRange(supabase, date, addDays(date, 1)),
  ]);

  const entries: AgendaEntry[] = [];
  for (const t of todos) {
    entries.push({
      key: "td" + t.id,
      time: t.due_time,
      end: null,
      slot: t.due_time ? "timed" : "allday",
      title: t.title,
      sub: t.notes,
      done: t.done ? 1 : 0,
      planned: 1,
      kind: "todo",
      tone: "todo",
    });
  }
  const fmtRange = (a: string, b: string) => {
    const f = (x: string) => `${Number(x.slice(8))}/${Number(x.slice(5, 7))}`;
    return `${f(a)}–${f(b)}`;
  };
  for (const st of stages.filter((x) => covers(x, date))) {
    const ongoing = st.end_date && !landsOn(st, date);
    entries.push({
      key: "st" + st.id,
      time: st.start_time,
      end: st.end_time,
      slot: st.start_time ? "timed" : "allday",
      title: st.label,
      sub: [
        st.comp.name,
        st.end_date ? (ongoing ? `lagi jalan ${fmtRange(st.date, st.end_date)}` : `rentang ${fmtRange(st.date, st.end_date)}`) : null,
        st.location,
      ]
        .filter(Boolean)
        .join(" · "),
      done: st.done ? 1 : 0,
      planned: 0,
      kind: "lomba",
      badge: st.comp.short_name,
      tone: stageTone(st.label),
    });
  }
  for (const ev of events.filter((x) => covers(x, date))) {
    entries.push({
      key: "ev" + ev.id,
      time: ev.start_time,
      end: ev.end_time,
      slot: ev.start_time ? "timed" : "allday",
      title: ev.title,
      sub: [ev.location, ev.notes].filter(Boolean).join(" · ") || null,
      done: 0,
      planned: 0,
      kind: "acara",
      badge: ev.kind,
      tone: eventTone(ev.kind),
    });
  }
  for (const m of meals) {
    entries.push({
      key: "m" + m.id,
      time: m.slot_time,
      end: null,
      slot: m.slot_time ? "timed" : "lain",
      title: m.name,
      done: m.done ? 1 : 0,
      planned: 1,
      kind: "makan",
    });
  }

  const allItems = ((schedule.data as ScheduleItem[] | null) ?? []).filter((it) => it.days.includes(dow));
  // Jam rutinitas skincare nempel ke entri skincare-nya, bukan jadi entri sendiri.
  const skinTime = routineTimesFor(allItems, dow);
  const items = allItems.filter((it) => !(it.kind === "skincare" && it.routine));
  const workoutDone = workout.today.filter((e) => e.done).length;
  const weightKg = weight.data ? Number(weight.data.weight_kg) : null;
  let hasTrainingItem = false;
  for (const it of items) {
    const base = {
      key: "s" + it.id,
      time: it.start_time,
      end: it.end_time,
      slot: (it.start_time ? "timed" : "lain") as AgendaEntry["slot"],
      title: it.title,
      kind: it.kind === "makan" || it.kind === "skincare" ? "lain" : it.kind,
    } as const;
    if (it.kind === "latihan") {
      hasTrainingItem = true;
      entries.push({
        ...base,
        sub: workout.today.length ? workout.today.map((e) => e.name).join(", ") : it.notes,
        done: workoutDone,
        planned: workout.today.length,
      });
    } else if (it.kind === "timbang") {
      entries.push({
        ...base,
        sub: weightKg != null ? `${weightKg.toLocaleString("id-ID")} kg` : it.notes,
        done: weightKg != null ? 1 : 0,
        planned: 1,
      });
    } else {
      entries.push({ ...base, sub: it.notes, done: 0, planned: 0 });
    }
  }
  // Hari latihan tanpa jadwal berjam: tetap tampil tanpa jam
  if (!hasTrainingItem && workout.today.length) {
    entries.push({
      key: "latihan",
      time: null,
      end: null,
      slot: "lain",
      title: "Latihan",
      sub: workout.today.map((e) => e.name).join(", "),
      done: workoutDone,
      planned: workout.today.length,
      kind: "latihan",
    });
  }

  for (const r of ["pagi", "malam"] as const) {
    const list = skin[r];
    if (!list.length) continue;
    const at = skinTime[r];
    entries.push({
      key: "skin-" + r,
      time: at,
      end: null,
      slot: at ? "timed" : r,
      title: `Skincare ${r}`,
      sub: list.map((s) => s.name).join(", "),
      done: list.filter((s) => s.done).length,
      planned: list.length,
      kind: "skincare",
    });
  }

  const order = { allday: 0, pagi: 1, timed: 2, malam: 3, lain: 4 };
  entries.sort((a, b) => order[a.slot] - order[b.slot] || (a.time ?? "").localeCompare(b.time ?? ""));

  const transactions = (txs.data ?? []).map((t) => {
    const cat = (Array.isArray(t.budget_categories) ? t.budget_categories[0] : t.budget_categories) as
      | { name: string; kind: string }
      | null;
    return {
      id: t.id as string,
      amount: Number(t.amount),
      note: t.note as string | null,
      createdAt: t.created_at as string,
      category: cat?.name ?? "?",
      income: cat?.kind === "pemasukan",
    };
  });

  const clash = clashDetails(stages.filter((x) => covers(x, date))).find((c) => c.date === date) ?? null;
  return { entries, transactions, weightKg, clash };
}

/** Jam rutinitas skincare (pagi/malam) buat satu hari dalam seminggu, dari schedule_items. */
export function routineTimesFor(items: ScheduleItem[], dow: number): Record<"pagi" | "malam", string | null> {
  const pick = (r: "pagi" | "malam") =>
    items
      .filter((it) => it.active !== false && it.kind === "skincare" && it.routine === r && it.days.includes(dow) && it.start_time)
      .sort((a, b) => (a.start_time ?? "").localeCompare(b.start_time ?? ""))[0]?.start_time ?? null;
  return { pagi: pick("pagi"), malam: pick("malam") };
}

/** Semua baris jam rutinitas skincare yang aktif. */
export async function getRoutineTimes(supabase: DB): Promise<ScheduleItem[]> {
  const { data } = await supabase
    .from("schedule_items")
    .select("*")
    .eq("active", true)
    .eq("kind", "skincare")
    .not("routine", "is", null)
    .order("start_time");
  return ((data as ScheduleItem[] | null) ?? []).filter((it) => it.kind === "skincare" && it.routine);
}

/** To-do yang jatuh tempo di [from, to). Kalau tabelnya belum ada, balik kosong. */
export async function getTodosInRange(supabase: DB, from: string, to: string): Promise<Todo[]> {
  const { data } = await supabase
    .from("todos")
    .select("*")
    .gte("due_date", from)
    .lt("due_date", to)
    .order("due_time", { nullsFirst: true });
  return ((data as Todo[] | null) ?? []).filter((t) => t.due_date && t.due_date >= from && t.due_date < to);
}

/** Semua to-do buat halaman To-do. ok = false kalau tabelnya belum ada. */
export async function getTodos(supabase: DB) {
  const { data, error } = await supabase
    .from("todos")
    .select("*")
    .order("due_date", { nullsFirst: false })
    .order("due_time", { nullsFirst: true })
    .order("created_at");
  return { ok: !error, todos: (data as Todo[] | null) ?? [] };
}
