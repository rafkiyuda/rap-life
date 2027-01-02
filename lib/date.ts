export const TZ = process.env.APP_TIMEZONE || "Asia/Jakarta";

/** Tanggal hari ini (YYYY-MM-DD) di zona waktu app. */
export function today(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** 0 = Minggu ... 6 = Sabtu, buat tanggal YYYY-MM-DD. */
export function weekday(date: string): number {
  return new Date(date + "T00:00:00Z").getUTCDay();
}

export function addDays(date: string, n: number): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Tanggal 1 di bulan itu, YYYY-MM-01. */
export function monthStart(date: string): string {
  return date.slice(0, 7) + "-01";
}

export function nextMonthStart(date: string): string {
  const d = new Date(monthStart(date) + "T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + 1);
  return d.toISOString().slice(0, 10);
}

export function shiftMonth(month: string, n: number): string {
  const d = new Date(monthStart(month) + "T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 7);
}

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export const HARI_PENDEK = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export function dayName(date: string): string {
  return HARI[weekday(date)];
}

export function prettyDate(date: string, withDay = false): string {
  const s = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(date + "T00:00:00Z"));
  return withDay ? `${dayName(date)}, ${s}` : s;
}

export function prettyMonth(ym: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(ym.slice(0, 7) + "-01T00:00:00Z"));
}

export function hhmm(t: string | null): string {
  return t ? t.slice(0, 5).replace(":", ".") : "";
}

export function daysBetween(a: string, b: string): number {
  return Math.round(
    (new Date(b + "T00:00:00Z").getTime() - new Date(a + "T00:00:00Z").getTime()) / 86400000,
  );
}

/** Sapaan sesuai jam di zona waktu app. */
export function greeting(): string {
  const h = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: TZ }).format(
      new Date(),
    ),
  );
  if (h < 4) return "Malam";
  if (h < 11) return "Pagi";
  if (h < 15) return "Siang";
  if (h < 19) return "Sore";
  return "Malam";
}

/** Sebutan hari relatif ke `from`: "hari ini", "besok", "lusa", atau nama harinya. */
export function relativeDay(from: string, date: string): string {
  const gap = daysBetween(from, date);
  if (gap === 0) return "hari ini";
  if (gap === 1) return "besok";
  if (gap === 2) return "lusa";
  return dayName(date);
}
