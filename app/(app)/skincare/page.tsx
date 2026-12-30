import { CheckItem } from "@/components/CheckItem";
import { DayPicker } from "@/components/DayPicker";
import { Mascot } from "@/components/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { SubmitButton } from "@/components/SubmitButton";
import {
  addProduct,
  addSkincareStep,
  archiveScheduleItem,
  deleteProduct,
  deleteSkincareStep,
  toggleProductActive,
  setRoutineTime,
  toggleSkincare,
} from "@/app/actions";
import { getSkincareDay } from "@/lib/data";
import { HARI_PENDEK, daysBetween, hhmm, prettyDate, today } from "@/lib/date";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Skincare · rap-life" };

export default async function SkincarePage() {
  const supabase = await createClient();
  const date = today();
  const { products, steps, pagi, malam, times, routineRows } = await getSkincareDay(supabase, date);
  const hari = (d: number[]) =>
    d.length === 7 ? "tiap hari" : [1, 2, 3, 4, 5, 6, 0].filter((x) => d.includes(x)).map((x) => HARI_PENDEK[x]).join(", ");

  return (
    <>
      <PageHeader mascot="panda" kicker="Rawat kulit lagi" title="Skincare" />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      {(
        [
          ["pagi", pagi],
          ["malam", malam],
        ] as const
      ).map(([routine, list]) => (
        <section key={routine} className={`${routine === "malam" ? "card-dark" : "card"} space-y-2`}>
          <h2 className="section-title capitalize">
            Rutinitas {routine}
            {times[routine] && <span className="text-sm font-bold opacity-60">{hhmm(times[routine])}</span>}
            <span className={`chip ml-auto ${routine === "malam" ? "border-white bg-black text-white" : ""}`}>
              {list.filter((s) => s.done).length}/{list.length}
            </span>
          </h2>
          {list.map((s) => (
            <CheckItem
              key={s.id}
              label={s.name}
              sub={s.product ? [s.product.brand, s.product.name].filter(Boolean).join(" ") : null}
              checked={s.done}
              action={toggleSkincare.bind(null, s.id, date)}
              dark={routine === "malam"}
            />
          ))}
          {!list.length && <p className="text-sm opacity-60">Nggak ada langkah buat hari ini.</p>}
        </section>
      ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <section className="card space-y-3">
        <h2 className="section-title">
          <Mascot name="owl" size={32} /> Jam rutinitas
        </h2>
        {routineRows.length ? (
          <ul className="divide-y-2 divide-dashed divide-neutral-200">
            {routineRows.map((r) => (
              <li key={r.id} className="flex items-center gap-2 py-2">
                <span className="chip w-16 justify-center">{r.routine}</span>
                <span className="w-14 font-black tabular-nums">{hhmm(r.start_time)}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-neutral-500">{hari(r.days)}</span>
                <form action={archiveScheduleItem.bind(null, r.id)}>
                  <button className="btn-x" aria-label="Hapus jam">×</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-neutral-500">Belum ada jam. Rutinitas tampil sebagai &quot;pagi&quot; atau &quot;malam&quot; aja di kalender.</p>
        )}
        <form action={setRoutineTime} className="space-y-2 rounded-2xl bg-neutral-100 p-3">
          <div className="grid grid-cols-2 gap-2">
            <select name="routine" className="field">
              <option value="pagi">pagi</option>
              <option value="malam">malam</option>
            </select>
            <input name="start_time" type="time" className="field" required />
          </div>
          <p className="text-xs text-neutral-500">Hari (kosongin = tiap hari). Jam lama di hari yang sama otomatis diganti.</p>
          <DayPicker />
          <SubmitButton className="btn w-full">Simpan jam</SubmitButton>
        </form>
      </section>

      <section className="card space-y-3">
        <h2 className="section-title">
          <Mascot name="fox" size={32} /> Atur langkah
        </h2>
        <ul className="divide-y-2 divide-dashed divide-neutral-200">
          {steps.map((s) => (
            <li key={s.id} className="flex items-center gap-2 py-2">
              <span className="chip w-16 justify-center">{s.routine}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{s.name}</span>
                <span className="block text-xs text-neutral-500">
                  {s.days.length === 7 ? "tiap hari" : s.days.map((d) => HARI_PENDEK[d]).join(", ")}
                  {s.product ? ` · ${s.product.name}` : ""}
                </span>
              </span>
              <form action={deleteSkincareStep.bind(null, s.id)}>
                <button className="btn-x" aria-label="Hapus langkah">×</button>
              </form>
            </li>
          ))}
        </ul>
        <form action={addSkincareStep} className="space-y-2 rounded-2xl bg-neutral-100 p-3">
          <div className="grid grid-cols-[auto_1fr] gap-2">
            <select name="routine" className="field w-auto">
              <option value="pagi">pagi</option>
              <option value="malam">malam</option>
            </select>
            <input name="name" placeholder="misal: Toner, Serum, Exfoliate" className="field" required />
          </div>
          {products.length > 0 && (
            <select name="product_id" className="field" defaultValue="">
              <option value="">(tanpa produk)</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {[p.brand, p.name].filter(Boolean).join(" ")}
                </option>
              ))}
            </select>
          )}
          <p className="text-xs text-neutral-500">Hari (kosongin = tiap hari)</p>
          <DayPicker />
          <input name="sort" type="number" placeholder="urutan (1, 2, 3...)" className="field" />
          <SubmitButton className="btn w-full">Tambah langkah</SubmitButton>
        </form>
      </section>

      <section className="card space-y-3">
        <h2 className="section-title">Rak produk</h2>
        {products.length ? (
          <ul className="grid grid-cols-2 gap-2 xl:grid-cols-3">
            {products.map((p) => (
              <li key={p.id} className={`rounded-2xl border-2 border-black p-3 ${p.active ? "bg-white" : "bg-neutral-200 opacity-70"}`}>
                <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">{p.category || "produk"}</p>
                <p className="font-bold leading-tight">{p.name}</p>
                {p.brand && <p className="text-xs text-neutral-500">{p.brand}</p>}
                {p.opened_on && (
                  <p className="mt-1 text-xs text-neutral-500">
                    dibuka {prettyDate(p.opened_on)} ({daysBetween(p.opened_on, date)} hari)
                  </p>
                )}
                <div className="mt-2 flex gap-1">
                  <form action={toggleProductActive.bind(null, p.id, p.active)}>
                    <button className="btn-ghost">{p.active ? "Habis" : "Pakai lagi"}</button>
                  </form>
                  <form action={deleteProduct.bind(null, p.id)}>
                    <button className="btn-ghost">Hapus</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-neutral-500">Belum ada produk. Tambahin yang kamu pakai sekarang.</p>
        )}
        <form action={addProduct} className="space-y-2 rounded-2xl bg-neutral-100 p-3">
          <input name="name" placeholder="Nama produk" className="field" required />
          <div className="grid grid-cols-2 gap-2">
            <input name="brand" placeholder="Brand" className="field" />
            <input name="category" placeholder="Kategori (sunscreen...)" className="field" />
          </div>
          <label className="block">
            <span className="label">Tanggal dibuka</span>
            <input name="opened_on" type="date" className="field" />
          </label>
          <input name="notes" placeholder="Catatan" className="field" />
          <SubmitButton className="btn w-full">Tambah produk</SubmitButton>
        </form>
      </section>
      </div>
    </>
  );
}
