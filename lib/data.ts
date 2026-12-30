import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, monthStart, nextMonthStart, weekday } from "./date";
import type {
  BudgetCategory,
  BudgetOverride,
  Exercise,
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
  const [steps, checks, products] = await Promise.all([
    supabase.from("skincare_steps").select("*").eq("active", true).order("sort"),
    supabase.from("skincare_checks").select("step_id").eq("checked_on", date),
    supabase.from("skincare_products").select("*").order("created_at"),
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
