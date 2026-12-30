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
