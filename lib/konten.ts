import type { SupabaseClient } from "@supabase/supabase-js";
import type { ContentJournal, ContentKind, ContentStatus, ContentVideo } from "./types";

type DB = SupabaseClient;

export const STATUSES: { value: ContentStatus; label: string; emoji: string }[] = [
  { value: "ide", label: "Ide", emoji: "💡" },
  { value: "draft", label: "Draft", emoji: "✍️" },
  { value: "rekam", label: "Rekam", emoji: "🎙️" },
  { value: "edit", label: "Edit", emoji: "✂️" },
  { value: "tayang", label: "Tayang", emoji: "🚀" },
];

export const KINDS: { value: ContentKind; label: string }[] = [
  { value: "opini", label: "Opini" },
  { value: "seri", label: "Seri setup → production" },
  { value: "deep-dive", label: "Deep dive" },
  { value: "tutorial", label: "Tutorial" },
  { value: "live", label: "Live" },
  { value: "short", label: "Short" },
];

export const KIND_LABEL: Record<ContentKind, string> = Object.fromEntries(KINDS.map((k) => [k.value, k.label])) as Record<
  ContentKind,
  string
>;

export const JOURNAL_TAGS = [
  { value: "ide", label: "💡 ide" },
  { value: "riset", label: "🔎 riset" },
  { value: "latihan", label: "🗣️ latihan" },
  { value: "rekam", label: "🎬 rekam" },
  { value: "evaluasi", label: "📈 evaluasi" },
] as const;

export function isStatus(s: string | null): s is ContentStatus {
  return STATUSES.some((x) => x.value === s);
}

export function isKind(s: string | null): s is ContentKind {
  return KINDS.some((x) => x.value === s);
}

function normalize(v: ContentVideo): ContentVideo {
  return {
    ...v,
    alt_titles: v.alt_titles ?? [],
    segments: Array.isArray(v.segments) ? v.segments : [],
    concepts: Array.isArray(v.concepts) ? v.concepts : [],
  };
}

/** Semua video plus jumlah catatan jurnal per video. ok=false kalau tabelnya belum dibikin. */
export async function getContentList(supabase: DB) {
  const [videosRes, journalRes] = await Promise.all([
    supabase.from("content_videos").select("*").order("sort").order("created_at"),
    supabase.from("content_journal").select("video_id, created_at").order("created_at", { ascending: false }).limit(2000),
  ]);
  const ok = !videosRes.error;
  const videos = ((videosRes.data as ContentVideo[] | null) ?? []).map(normalize);
  const notes = new Map<string, number>();
  const lastNote = new Map<string, string>();
  for (const j of (journalRes.data as { video_id: string; created_at: string }[] | null) ?? []) {
    notes.set(j.video_id, (notes.get(j.video_id) ?? 0) + 1);
    if (!lastNote.has(j.video_id)) lastNote.set(j.video_id, j.created_at);
  }
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s.value, videos.filter((v) => v.status === s.value).length])) as Record<
    ContentStatus,
    number
  >;
  return { ok, videos, notes, lastNote, byStatus, totalNotes: [...notes.values()].reduce((a, b) => a + b, 0) };
}

/** Satu video, jurnalnya, dan tetangganya (buat tombol sebelum/berikutnya). */
export async function getContentVideo(supabase: DB, id: string) {
  const [videoRes, journalRes, listRes] = await Promise.all([
    supabase.from("content_videos").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("content_journal")
      .select("*")
      .eq("video_id", id)
      .order("written_on", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.from("content_videos").select("id, title, code").order("sort").order("created_at"),
  ]);
  const video = videoRes.data ? normalize(videoRes.data as ContentVideo) : null;
  const list = (listRes.data as Pick<ContentVideo, "id" | "title" | "code">[] | null) ?? [];
  const i = list.findIndex((v) => v.id === id);
  return {
    ok: !videoRes.error,
    video,
    journal: (journalRes.data as ContentJournal[] | null) ?? [],
    prev: i > 0 ? list[i - 1] : null,
    next: i >= 0 && i < list.length - 1 ? list[i + 1] : null,
  };
}
