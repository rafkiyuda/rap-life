import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays } from "./date";
import type { AgendaEvent, Competition, CompetitionStage } from "./types";

type DB = SupabaseClient;

export type StageWithComp = CompetitionStage & { comp: Pick<Competition, "id" | "short_name" | "name" | "status"> };

const lastDay = (s: { date: string; end_date: string | null }) => s.end_date ?? s.date;

/** Tahapan yang nyentuh rentang [from, to) (to eksklusif), lengkap sama info lombanya. */
export async function getStagesInRange(supabase: DB, from: string, to: string): Promise<StageWithComp[]> {
  const { data, error } = await supabase
    .from("competition_stages")
    .select("*, competitions(id, short_name, name, status)")
    .lt("date", to)
    .or(`end_date.gte.${from},and(end_date.is.null,date.gte.${from})`)
    .order("date");
  if (error || !data) return [];
  return data
    .map((r) => {
      const comp = (Array.isArray(r.competitions) ? r.competitions[0] : r.competitions) as StageWithComp["comp"] | null;
      return comp ? ({ ...(r as CompetitionStage), comp } as StageWithComp) : null;
    })
    .filter((s): s is StageWithComp => !!s && s.comp.status !== "dropped");
}

export async function getEventsInRange(supabase: DB, from: string, to: string): Promise<AgendaEvent[]> {
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .lt("date", to)
    .or(`end_date.gte.${from},and(end_date.is.null,date.gte.${from})`)
    .order("date")
    .order("start_time");
  if (error || !data) return [];
  return data as AgendaEvent[];
}

export function covers(s: { date: string; end_date: string | null }, day: string) {
  return s.date <= day && day <= lastDay(s);
}

/** Tahapan yang "jatuh" di hari itu: tahapan satu hari, atau awal/akhir rentang. */
export function landsOn(s: { date: string; end_date: string | null }, day: string) {
  return s.date === day || s.end_date === day;
}

/**
 * Tanggal bentrok: 2+ lomba punya tahapan yang jatuh di hari yang sama
 * (sama kayak RAP Labs). Rentang panjang yang cuma "lagi jalan" nggak dihitung bentrok.
 */
export function clashDays(stages: StageWithComp[]): Map<string, string[]> {
  const byDay = new Map<string, Set<string>>();
  for (const s of stages) {
    for (const d of new Set([s.date, lastDay(s)])) {
      if (!byDay.has(d)) byDay.set(d, new Set());
      byDay.get(d)!.add(s.comp.short_name);
    }
  }
  const out = new Map<string, string[]>();
  for (const [d, set] of byDay) if (set.size > 1) out.set(d, [...set].sort());
  return out;
}

export async function getCompetitionsWithStages(supabase: DB) {
  const [comps, stages] = await Promise.all([
    supabase.from("competitions").select("*").order("created_at"),
    supabase.from("competition_stages").select("*").order("date").order("start_time"),
  ]);
  if (comps.error) return { ok: false as const, comps: [] };
  const byComp = new Map<string, CompetitionStage[]>();
  for (const s of (stages.data as CompetitionStage[]) ?? []) {
    if (!byComp.has(s.competition_id)) byComp.set(s.competition_id, []);
    byComp.get(s.competition_id)!.push(s);
  }
  return {
    ok: true as const,
    comps: ((comps.data as Competition[]) ?? []).map((c) => ({ ...c, stages: byComp.get(c.id) ?? [] })),
  };
}

/** Tahapan yang masih akan datang (atau lagi jalan) mulai hari ini. */
export async function getUpcomingStages(supabase: DB, today: string, days = 60) {
  return (await getStagesInRange(supabase, today, addDays(today, days))).filter(
    (s) => s.comp.status === "active" && !s.done,
  );
}

// ---------- penjelasan bentrok ----------

export type StageKind = "deadline" | "hadir" | "pengumuman" | "tahapan";

/** Tebak jenis tahapan dari labelnya, buat jelasin dampak bentroknya. */
export function stageKind(label: string): StageKind {
  const l = label.toLowerCase();
  if (/(submission|submit|deadline|pengumpulan|kumpul)/.test(l)) return "deadline";
  if (/(presentation|presentasi|pitching|visit|opening|ceremony|gala|conference|meeting|training|mentoring|lecture|tour|check-out|awarding|hadir|offline)/.test(l))
    return "hadir";
  if (/(announcement|pengumuman|release)/.test(l)) return "pengumuman";
  return "tahapan";
}

const KIND_LABEL: Record<StageKind, string> = {
  deadline: "deadline",
  hadir: "perlu hadir",
  pengumuman: "pengumuman",
  tahapan: "tahapan",
};

export type ClashItem = {
  short: string;
  comp: string;
  label: string;
  kind: StageKind;
  kindLabel: string;
  range: string | null;
  edge: "mulai" | "akhir" | null;
  note: string | null;
};

export type ClashDetail = {
  date: string;
  comps: string[];
  items: ClashItem[];
  ongoing: ClashItem[];
  reason: string;
};

function shortDate(d: string) {
  const bulan = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  return `${Number(d.slice(8))} ${bulan[Number(d.slice(5, 7)) - 1]}`;
}

function toItem(s: StageWithComp, day: string): ClashItem {
  const kind = stageKind(s.label);
  return {
    short: s.comp.short_name,
    comp: s.comp.name,
    label: s.label,
    kind,
    kindLabel: KIND_LABEL[kind],
    range: s.end_date ? `${shortDate(s.date)}–${shortDate(s.end_date)}` : null,
    edge: s.end_date ? (s.date === day ? "mulai" : s.end_date === day ? "akhir" : null) : null,
    note: s.note ?? null,
  };
}

function reasonFor(items: ClashItem[], ongoing: ClashItem[]): string {
  const uniq = (xs: ClashItem[]) => [...new Set(xs.map((x) => x.short))];
  const join = (xs: string[]) => xs.join(" dan ");
  const name = (i: ClashItem) => `${i.label} ${i.short}`;
  const hadir = items.filter((i) => i.kind === "hadir" && i.edge !== "akhir");
  const due = items.filter((i) => i.kind === "deadline" || i.edge === "akhir");
  const away = [...items, ...ongoing].find((i) => i.note);

  if (away) {
    const others = items.filter((i) => i.short !== away.short);
    if (others.length)
      return `Hari ini kamu lagi ikut ${away.short} (${away.note}), jadi ${others.map(name).join(", ")} perlu diurus dari sana (online) atau dikelarin sebelum berangkat.`;
  }
  if (uniq(hadir).length >= 2)
    return `Ada acara ${join(uniq(hadir))} di hari yang sama, jadi kamu nggak bisa hadir penuh di dua-duanya. Pilih prioritas atau minta anggota tim wakilin salah satu.`;
  if (hadir.length && due.some((d) => !hadir.includes(d)))
    return `${due.map(name).join(", ")} jatuh di hari yang sama sama ${hadir.map(name).join(", ")}, jadi kelarin yang harus dikumpul sehari sebelumnya.`;
  if (uniq(due).length >= 2)
    return `Ada ${due.length} batas waktu (${join(uniq(due))}) di hari yang sama, jadi salah satu sebaiknya dikelarin lebih awal.`;
  if (items.some((i) => i.kind === "pengumuman"))
    return `${join(uniq(items))} sama-sama punya tahapan di hari ini. Salah satunya cuma pengumuman atau rilis case, jadi lebih ringan, tapi sisihin waktu buat bacanya.`;
  return `${join(uniq(items))} sama-sama punya tahapan di hari ini, jadi atur waktunya dari jauh hari.`;
}

/**
 * Detail tiap tanggal bentrok: tahapan mana dari lomba mana, plus rentang lomba lain yang lagi jalan.
 * `stages` boleh berisi tahapan sebulan atau lebih; yang dipakai cuma yang nyentuh tiap tanggal bentrok.
 */
export function clashDetails(stages: StageWithComp[]): ClashDetail[] {
  const out: ClashDetail[] = [];
  for (const [date, comps] of clashDays(stages)) {
    const landing = stages.filter((s) => landsOn(s, date));
    const ongoing = stages.filter((s) => s.end_date && covers(s, date) && !landsOn(s, date));
    const items = landing.map((s) => toItem(s, date));
    const ongoingItems = ongoing.map((s) => toItem(s, date));
    out.push({
      date,
      comps,
      items,
      ongoing: ongoingItems,
      reason: reasonFor(items, ongoingItems),
    });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
