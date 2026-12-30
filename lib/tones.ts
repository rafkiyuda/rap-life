/**
 * Warna per jenis kegiatan, dipakai di kalender, legenda, dan detail hari.
 * Class Tailwind ditulis lengkap (jangan dirakit) biar ke-generate.
 */
export type Tone =
  | "makan"
  | "latihan"
  | "skincare"
  | "timbang"
  | "final"
  | "deadline"
  | "pengumuman"
  | "tahapan"
  | "meeting"
  | "kelas"
  | "pribadi"
  | "acara"
  | "todo";

type ToneStyle = {
  label: string;
  /** Warna isi (hex), buat titik setengah isi. */
  hex: string;
  /** Chip / kotak berwarna, dengan warna teks yang kebaca. */
  chip: string;
  /** Titik penuh. */
  fill: string;
  /** Garis titik kosong. */
  ring: string;
};

export const TONES: Record<Tone, ToneStyle> = {
  makan: { label: "makan", hex: "#f97316", chip: "bg-orange-500 text-black", fill: "bg-orange-500", ring: "border-orange-500" },
  latihan: { label: "latihan", hex: "#2563eb", chip: "bg-blue-600 text-white", fill: "bg-blue-600", ring: "border-blue-600" },
  skincare: { label: "skincare", hex: "#ec4899", chip: "bg-pink-500 text-black", fill: "bg-pink-500", ring: "border-pink-500" },
  timbang: { label: "timbang", hex: "#059669", chip: "bg-emerald-600 text-white", fill: "bg-emerald-600", ring: "border-emerald-600" },
  final: { label: "final lomba", hex: "#dc2626", chip: "bg-red-600 text-white", fill: "bg-red-600", ring: "border-red-600" },
  deadline: { label: "deadline lomba", hex: "#7c3aed", chip: "bg-violet-600 text-white", fill: "bg-violet-600", ring: "border-violet-600" },
  pengumuman: { label: "pengumuman / rilis case", hex: "#facc15", chip: "bg-yellow-400 text-black", fill: "bg-yellow-400", ring: "border-yellow-400" },
  tahapan: { label: "tahapan lomba lain (TM, mentoring, visit)", hex: "#a3e635", chip: "bg-lime-400 text-black", fill: "bg-lime-400", ring: "border-lime-400" },
  meeting: { label: "meeting", hex: "#0d9488", chip: "bg-teal-600 text-white", fill: "bg-teal-600", ring: "border-teal-600" },
  kelas: { label: "kelas", hex: "#f59e0b", chip: "bg-amber-500 text-black", fill: "bg-amber-500", ring: "border-amber-500" },
  pribadi: { label: "acara pribadi", hex: "#7dd3fc", chip: "bg-sky-300 text-black", fill: "bg-sky-300", ring: "border-sky-300" },
  todo: { label: "to-do", hex: "#92400e", chip: "bg-amber-800 text-white", fill: "bg-amber-800", ring: "border-amber-800" },
  acara: { label: "acara lain", hex: "#a3a3a3", chip: "bg-neutral-400 text-black", fill: "bg-neutral-400", ring: "border-neutral-400" },
};

/** Jenis tahapan lomba dari labelnya. Final dicek duluan (semifinal dan finalist bukan final). */
export function stageTone(label: string): Tone {
  const l = label.toLowerCase();
  if (/\bfinal\b/.test(l.replace(/semi[- ]?final/g, ""))) return "final";
  if (/(submission|submit|deadline|pengumpulan|kumpul)/.test(l)) return "deadline";
  if (/(announcement|pengumuman|release)/.test(l)) return "pengumuman";
  return "tahapan";
}

export function eventTone(kind: string): Tone {
  return kind === "meeting" || kind === "kelas" || kind === "pribadi" ? kind : "acara";
}
