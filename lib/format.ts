export function rupiah(n: number | null | undefined): string {
  if (n == null) return "-";
  return "Rp" + new Intl.NumberFormat("id-ID").format(Math.round(n));
}

/** "Rp2,1 jt" / "Rp400 rb" buat kartu yang sempit. */
export function rupiahShort(n: number | null | undefined): string {
  if (n == null) return "-";
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1_000_000)
    return `${sign}Rp${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(abs / 1_000_000)} jt`;
  if (abs >= 1_000) return `${sign}Rp${Math.round(abs / 1_000)} rb`;
  return `${sign}Rp${abs}`;
}

export function kg(n: number | null | undefined): string {
  if (n == null) return "-";
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(n) + " kg";
}

/** Ambil angka dari input "2.100.000" / "2,1jt" / "400rb". */
export function parseAmount(raw: FormDataEntryValue | null): number | null {
  if (raw == null) return null;
  let s = String(raw).trim().toLowerCase().replace(/\s|rp/g, "");
  if (!s) return null;
  let mult = 1;
  if (s.endsWith("jt")) {
    mult = 1_000_000;
    s = s.slice(0, -2);
  } else if (s.endsWith("rb") || s.endsWith("k")) {
    mult = 1_000;
    s = s.replace(/(rb|k)$/, "");
  }
  if (mult > 1) s = s.replace(",", ".");
  else s = s.replace(/[.,]/g, "");
  const n = Number(s) * mult;
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

export function parseDecimal(raw: FormDataEntryValue | null): number | null {
  if (raw == null) return null;
  const s = String(raw).trim().replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
