export function Progress({ value, max, dark = false }: { value: number; max: number; dark?: boolean }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const over = max > 0 && value > max;
  return (
    <div
      className={`h-3.5 w-full overflow-hidden rounded-full border-2 ${dark ? "border-white" : "border-black"} ${
        over ? "stripes" : ""
      }`}
    >
      <div
        className={`h-full rounded-full ${dark ? "bg-white" : "bg-black"}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
