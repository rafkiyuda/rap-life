export type Settings = {
  user_id: string;
  display_name: string | null;
  height_cm: number | null;
  start_weight_kg: number | null;
  target_weight_kg: number | null;
  target_date: string | null;
  monthly_income: number | null;
  english_goal?: string | null;
  english_goal_date?: string | null;
  english_daily_minutes?: number | null;
};

export type WeightLog = { id: string; logged_on: string; weight_kg: number; note: string | null };

export type MealSlot = { id: string; name: string; slot_time: string | null; sort: number; active: boolean };

export type Exercise = {
  id: string;
  name: string;
  sets: number | null;
  reps: string | null;
  days: number[];
  phase: "rumah" | "gym";
  sort: number;
  active: boolean;
};

export type SkincareProduct = {
  id: string;
  name: string;
  brand: string | null;
  category: string | null;
  opened_on: string | null;
  notes: string | null;
  active: boolean;
};

export type SkincareStep = {
  id: string;
  routine: "pagi" | "malam";
  name: string;
  product_id: string | null;
  days: number[];
  sort: number;
  active: boolean;
};

export type BudgetCategory = {
  id: string;
  name: string;
  kind: "pengeluaran" | "pemasukan";
  monthly_budget: number | null;
  sort: number;
  active: boolean;
};

export type BudgetOverride = { id: string; category_id: string; month: string; amount: number };

export type Transaction = {
  id: string;
  category_id: string;
  amount: number;
  occurred_on: string;
  note: string | null;
};

export type ScheduleItem = {
  id: string;
  title: string;
  kind: "latihan" | "timbang" | "skincare" | "makan" | "lain";
  days: number[];
  start_time: string | null;
  end_time: string | null;
  notes: string | null;
  /** Diisi kalau baris ini jam rutinitas skincare. */
  routine?: "pagi" | "malam" | null;
  active: boolean;
};

export type Competition = {
  id: string;
  slug: string;
  short_name: string;
  name: string;
  organizer: string | null;
  category: string | null;
  status: "active" | "done" | "dropped";
  link: string | null;
  notes: string | null;
};

export type CompetitionStage = {
  id: string;
  competition_id: string;
  label: string;
  date: string;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  note?: string | null;
  done: boolean;
};

export type AgendaEvent = {
  id: string;
  title: string;
  kind: "meeting" | "kelas" | "pribadi" | "lain";
  date: string;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  notes: string | null;
  competition_id: string | null;
};

export type Todo = {
  id: string;
  title: string;
  notes: string | null;
  tag: string | null;
  due_date: string | null;
  due_time: string | null;
  done: boolean;
  done_at: string | null;
  created_at: string;
};

export type EnglishLesson = {
  day_no: number;
  title: string;
  formula: string;
  explain: string;
  hint_id: string | null;
  examples: string[];
  mistake: string | null;
  prompt: string;
};

export type EnglishWord = {
  lesson_day: number;
  sort: number;
  word: string;
  meaning: string;
  hint_id: string | null;
  example: string;
};

export type EnglishFeeling = "susah" | "oke" | "lancar";

export type EnglishLog = {
  id: string;
  practiced_on: string;
  lesson_day: number | null;
  minutes: number;
  feeling: EnglishFeeling | null;
  notes: string | null;
  created_at: string;
};

export type ContentKind = "opini" | "seri" | "deep-dive" | "tutorial" | "live" | "short";
export type ContentStatus = "ide" | "draft" | "rekam" | "edit" | "tayang";
export type ContentSegment = { time?: string | null; title: string; detail?: string | null };
export type ContentConcept = { name: string; tech?: string | null; nonit?: string | null };

export type ContentVideo = {
  id: string;
  sort: number;
  kind: ContentKind;
  code: string | null;
  title: string;
  alt_titles: string[];
  hook: string | null;
  summary: string | null;
  duration: string | null;
  status: ContentStatus;
  segments: ContentSegment[];
  concepts: ContentConcept[];
  extra: string | null;
  publish_on: string | null;
  video_url: string | null;
  source_url: string | null;
  updated_at: string;
};

export type ContentJournalTag = "ide" | "riset" | "latihan" | "rekam" | "evaluasi";

export type ContentJournal = {
  id: string;
  video_id: string;
  written_on: string;
  tag: ContentJournalTag | null;
  body: string;
  created_at: string;
};
