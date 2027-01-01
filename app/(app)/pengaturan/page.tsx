import { DayPicker } from "@/components/DayPicker";
import { Mascot } from "@/components/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { PushToggle } from "@/components/PushToggle";
import { SubmitButton } from "@/components/SubmitButton";
import {
  addCategory,
  addExercise,
  addMealSlot,
  addScheduleItem,
  archiveCategory,
  archiveExercise,
  archiveMealSlot,
  archiveScheduleItem,
  saveSettings,
  signOut,
} from "@/app/actions";
import { saveReminderSettings } from "@/app/push-actions";
import { getSettings, getWorkoutDay } from "@/lib/data";
import { HARI_PENDEK, hhmm, today } from "@/lib/date";
import { createClient, currentUser } from "@/lib/supabase/server";
import type { BudgetCategory, MealSlot, ScheduleItem } from "@/lib/types";

export const metadata = { title: "Atur · rap-life" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const [settings, workout, slots, cats, auth, schedule] = await Promise.all([
    getSettings(supabase),
    getWorkoutDay(supabase, today()),
    supabase.from("meal_slots").select("*").eq("active", true).order("sort"),
    supabase.from("budget_categories").select("*").eq("active", true).order("sort"),
    currentUser(supabase),
    supabase.from("schedule_items").select("*").eq("active", true).order("start_time"),
  ]);

  return (
    <>
      <PageHeader mascot="penguin" kicker={auth?.email ?? ""} title="Atur" />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <section className="card space-y-3">
        <h2 className="section-title">Data pribadi</h2>
        <p className="text-xs text-neutral-500">Angka ini cuma disimpan di database Supabase kamu, nggak di repo.</p>
        <form action={saveSettings} className="space-y-2">
          <label className="block">
            <span className="label">Nama panggilan</span>
            <input name="display_name" defaultValue={settings?.display_name ?? ""} placeholder="Rap" className="field" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="label">Tinggi (cm)</span>
              <input name="height_cm" inputMode="decimal" defaultValue={settings?.height_cm ?? ""} className="field" />
            </label>
            <label className="block">
              <span className="label">Berat awal (kg)</span>
              <input name="start_weight_kg" inputMode="decimal" defaultValue={settings?.start_weight_kg ?? ""} className="field" />
            </label>
            <label className="block">
              <span className="label">Target berat (kg)</span>
              <input name="target_weight_kg" inputMode="decimal" defaultValue={settings?.target_weight_kg ?? ""} className="field" />
            </label>
            <label className="block">
              <span className="label">Target tanggal</span>
              <input name="target_date" type="date" defaultValue={settings?.target_date ?? ""} className="field" />
            </label>
          </div>
          <label className="block">
            <span className="label">Gaji / pemasukan per bulan (target)</span>
            <input name="monthly_income" inputMode="decimal" defaultValue={settings?.monthly_income ?? ""} placeholder="7.800.000" className="field" />
          </label>
          <SubmitButton className="btn w-full">Simpan</SubmitButton>
        </form>
      </section>

      <section className="card space-y-3">
        <h2 className="section-title">
          <Mascot name="cat" size={32} /> Pengingat
        </h2>
        <p className="text-xs text-neutral-500">
          Kalau makan, skincare, latihan, timbang, atau to-do berjam belum dicentang setelah lewat jamnya, HP kamu dapet notifikasi.
        </p>
        <PushToggle />
        {settings && "reminder_delay_min" in settings ? (
          <form action={saveReminderSettings} className="space-y-2 rounded-2xl bg-neutral-100 p-3">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" name="reminders_on" defaultChecked={settings.reminders_on !== false} className="h-4 w-4 accent-black" />
              Kirim pengingat
            </label>
            <label className="block">
              <span className="label">Ingetin setelah lewat (menit)</span>
              <input
                name="reminder_delay_min"
                type="number"
                min={0}
                max={240}
                step={5}
                inputMode="numeric"
                defaultValue={settings.reminder_delay_min ?? 30}
                className="field"
              />
            </label>
            <SubmitButton className="btn w-full">Simpan pengingat</SubmitButton>
          </form>
        ) : (
          <p className="text-sm font-semibold">Jalanin migration 20270102020000_reminders.sql dulu biar setting pengingat muncul.</p>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="section-title">
          <Mascot name="owl" size={32} /> Jadwal berjam
        </h2>
        <p className="text-xs text-neutral-500">Muncul di kalender pas tanggalnya diklik. Jadwal makan diatur di bagian sebelah.</p>
        {schedule.error ? (
          <p className="text-sm font-semibold">Tabel jadwal belum ada. Jalanin migration 20261231000000_schedule.sql dulu.</p>
        ) : (
          <ul className="divide-y-2 divide-dashed divide-neutral-200">
            {((schedule.data as ScheduleItem[]) ?? []).filter((it) => !(it.kind === "skincare" && it.routine)).map((it) => (
              <li key={it.id} className="flex items-center gap-2 py-2">
                <span className="w-24 text-sm tabular-nums text-neutral-500">
                  {hhmm(it.start_time) || "-"}
                  {it.end_time ? `–${hhmm(it.end_time)}` : ""}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{it.title}</span>
                  <span className="block text-xs text-neutral-500">
                    {it.kind} · {it.days.length === 7 ? "tiap hari" : it.days.map((d) => HARI_PENDEK[d]).join(", ")}
                  </span>
                </span>
                <form action={archiveScheduleItem.bind(null, it.id)}>
                  <button className="btn-x" aria-label="Hapus">×</button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <form action={addScheduleItem} className="space-y-2 rounded-2xl bg-neutral-100 p-3">
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <input name="title" placeholder="misal: Les bahasa Inggris" className="field" required />
            <select name="kind" className="field w-auto">
              <option value="lain">lain</option>
              <option value="latihan">latihan</option>
              <option value="timbang">timbang</option>
              <option value="skincare">skincare</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="label">Mulai</span>
              <input name="start_time" type="time" className="field" />
            </label>
            <label className="block">
              <span className="label">Selesai</span>
              <input name="end_time" type="time" className="field" />
            </label>
          </div>
          <DayPicker />
          <SubmitButton className="btn w-full">Tambah jadwal</SubmitButton>
        </form>
      </section>

      <section className="card space-y-3">
        <h2 className="section-title">
          <Mascot name="hamster" size={32} /> Jadwal makan
        </h2>
        <ul className="divide-y-2 divide-dashed divide-neutral-200">
          {((slots.data as MealSlot[]) ?? []).map((s) => (
            <li key={s.id} className="flex items-center gap-2 py-2">
              <span className="w-12 text-sm text-neutral-500">{hhmm(s.slot_time)}</span>
              <span className="flex-1 font-semibold">{s.name}</span>
              <form action={archiveMealSlot.bind(null, s.id)}>
                <button className="btn-x" aria-label="Hapus">×</button>
              </form>
            </li>
          ))}
        </ul>
        <form action={addMealSlot} className="grid grid-cols-[1fr_auto_auto] gap-2">
          <input name="name" placeholder="Nama, misal: Protein shake" className="field" required />
          <input name="slot_time" type="time" className="field w-28" />
          <SubmitButton>+</SubmitButton>
        </form>
      </section>

      <section className="card space-y-3">
        <h2 className="section-title">
          <Mascot name="bear" size={32} /> Gerakan latihan
        </h2>
        <ul className="divide-y-2 divide-dashed divide-neutral-200">
          {workout.all.map((e) => (
            <li key={e.id} className="flex items-center gap-2 py-2">
              <span className="chip">{e.phase}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{e.name}</span>
                <span className="block text-xs text-neutral-500">
                  {[e.sets ? `${e.sets} set` : null, e.reps].filter(Boolean).join(" x ")} ·{" "}
                  {e.days.map((d) => HARI_PENDEK[d]).join(", ")}
                </span>
              </span>
              <form action={archiveExercise.bind(null, e.id)}>
                <button className="btn-x" aria-label="Hapus">×</button>
              </form>
            </li>
          ))}
        </ul>
        <form action={addExercise} className="space-y-2 rounded-2xl bg-neutral-100 p-3">
          <input name="name" placeholder="Gerakan, misal: Bench press" className="field" required />
          <div className="grid grid-cols-3 gap-2">
            <input name="sets" inputMode="numeric" placeholder="set" className="field" />
            <input name="reps" placeholder="reps" className="field" />
            <select name="phase" className="field">
              <option value="rumah">rumah</option>
              <option value="gym">gym</option>
            </select>
          </div>
          <DayPicker defaults={[1, 3, 6]} />
          <SubmitButton className="btn w-full">Tambah gerakan</SubmitButton>
        </form>
      </section>

      <section className="card space-y-3">
        <h2 className="section-title">
          <Mascot name="fox" size={32} /> Kategori budget
        </h2>
        <ul className="flex flex-wrap gap-1.5">
          {((cats.data as BudgetCategory[]) ?? []).map((c) => (
            <li key={c.id} className="chip gap-1">
              {c.name}
              <form action={archiveCategory.bind(null, c.id)}>
                <button className="ml-1 text-neutral-400 hover:text-black" aria-label={`Hapus ${c.name}`}>
                  ×
                </button>
              </form>
            </li>
          ))}
        </ul>
        <form action={addCategory} className="grid grid-cols-[1fr_auto] gap-2">
          <input name="name" placeholder="Kategori baru" className="field" required />
          <select name="kind" className="field w-auto">
            <option value="pengeluaran">keluar</option>
            <option value="pemasukan">masuk</option>
          </select>
          <input name="monthly_budget" inputMode="decimal" placeholder="budget per bulan (opsional)" className="field col-span-2" />
          <SubmitButton className="btn col-span-2">Tambah kategori</SubmitButton>
        </form>
      </section>

      </div>

      <form action={signOut} className="lg:max-w-xs">
        <button className="btn-ghost w-full py-2.5">Keluar</button>
      </form>
    </>
  );
}
