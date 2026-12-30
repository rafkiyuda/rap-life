import { HARI_PENDEK } from "@/lib/date";

/** Pilihan hari (0 = Minggu). Urutan tampil Senin dulu. */
export function DayPicker({ defaults = [] }: { defaults?: number[] }) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  return (
    <div className="flex flex-wrap gap-1.5">
      {order.map((d) => (
        <label key={d} className="cursor-pointer">
          <input type="checkbox" name="days" value={d} defaultChecked={defaults.includes(d)} className="peer sr-only" />
          <span className="block rounded-full border-2 border-black px-2.5 py-1 text-xs font-bold peer-checked:bg-black peer-checked:text-white">
            {HARI_PENDEK[d]}
          </span>
        </label>
      ))}
    </div>
  );
}
