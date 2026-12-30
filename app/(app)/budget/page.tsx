import Link from "next/link";
import { Mascot } from "@/components/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { Progress } from "@/components/Progress";
import { SubmitButton } from "@/components/SubmitButton";
import { addTransaction, deleteTransaction, saveCategoryBudget } from "@/app/actions";
import { getBudgetMonth, getSettings } from "@/lib/data";
import { prettyDate, prettyMonth, shiftMonth, today } from "@/lib/date";
import { rupiah, rupiahShort } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Budget · rap-life" };

export default async function BudgetPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  const now = today();
  const ym = m && /^\d{4}-\d{2}$/.test(m) ? m : now.slice(0, 7);
  const isThisMonth = ym === now.slice(0, 7);
  const supabase = await createClient();
  const [settings, b] = await Promise.all([getSettings(supabase), getBudgetMonth(supabase, ym + "-01")]);

  const income = b.income || settings?.monthly_income || 0;
  const incomeIsTarget = !b.income && !!settings?.monthly_income;
  const left = income - b.spent;
  const expenseCats = b.categories.filter((c) => c.kind === "pengeluaran");
  const catName = new Map(b.categories.map((c) => [c.id, c.name]));

  return (
    <>
      <PageHeader mascot="hamster" kicker="Uang masuk, uang keluar" title="Budget" />

      <div className="flex items-center justify-between lg:justify-start lg:gap-4">
        <Link href={`/budget?m=${shiftMonth(ym, -1)}`} className="btn-ghost" aria-label="Bulan sebelumnya">
          ←
        </Link>
        <p className="font-black capitalize">{prettyMonth(ym)}</p>
        <Link href={`/budget?m=${shiftMonth(ym, 1)}`} className="btn-ghost" aria-label="Bulan berikutnya">
          →
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <div className="card">
          <div className="flex items-start justify-between">
            <p className="label">Pemasukan</p>
            <Mascot name="bunny" size={28} />
          </div>
          <p className="text-xl font-black">{rupiahShort(income)}</p>
          {incomeIsTarget && <p className="text-[11px] text-neutral-500">target gaji (belum dicatat)</p>}
        </div>
        <div className="card-soft">
          <div className="flex items-start justify-between">
            <p className="label">Pengeluaran</p>
            <Mascot name="bear" size={28} />
          </div>
          <p className="text-xl font-black">{rupiahShort(b.spent)}</p>
          <p className="text-[11px] text-neutral-500">rencana {rupiahShort(b.planned)}</p>
        </div>
        <div className="card-dark col-span-2 flex items-center gap-3">
          <Mascot name="panda" size={44} />
          <div className="flex-1">
            <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">Sisa uang</p>
            <p className="text-3xl font-black">{rupiah(left)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
      <section className="card space-y-2">
        <h2 className="section-title">Catat transaksi</h2>
        <form action={addTransaction} className="space-y-2">
          <input name="amount" inputMode="decimal" placeholder="25.000 atau 25rb" className="field text-lg font-bold" required />
          <select name="category_id" className="field" required defaultValue="">
            <option value="" disabled>
              Pilih kategori
            </option>
            <optgroup label="Pengeluaran">
              {expenseCats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Pemasukan">
              {b.categories
                .filter((c) => c.kind === "pemasukan")
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </optgroup>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input name="occurred_on" type="date" defaultValue={isThisMonth ? now : `${ym}-01`} className="field" />
            <input name="note" placeholder="catatan" className="field" />
          </div>
          <SubmitButton className="btn w-full">Simpan</SubmitButton>
        </form>
      </section>

      <section className="card space-y-3">
        <h2 className="section-title">
          <Mascot name="fox" size={32} /> Per kategori
        </h2>
        <ul className="space-y-3">
          {expenseCats.map((c) => (
            <li key={c.id}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{c.name}</span>
                <span className="text-sm">
                  <b>{rupiahShort(c.spent)}</b>
                  <span className="text-neutral-500"> / {c.budget != null ? rupiahShort(c.budget) : "belum diatur"}</span>
                </span>
              </div>
              {c.budget != null && (
                <div className="mt-1">
                  <Progress value={c.spent} max={c.budget} />
                </div>
              )}
              <details className="mt-1">
                <summary className="cursor-pointer text-xs font-bold text-neutral-500">ubah budget</summary>
                <form action={saveCategoryBudget} className="mt-2 space-y-2 rounded-2xl bg-neutral-100 p-3">
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="month" value={`${ym}-01`} />
                  <input
                    name="amount"
                    inputMode="decimal"
                    defaultValue={c.budget ?? ""}
                    placeholder="kosongin = hapus"
                    className="field"
                  />
                  <div className="flex flex-wrap gap-3 text-sm">
                    <label className="flex items-center gap-1.5">
                      <input type="radio" name="scope" value="all" defaultChecked /> semua bulan
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input type="radio" name="scope" value="month" /> cuma {prettyMonth(ym)}
                    </label>
                  </div>
                  <SubmitButton className="btn-ghost">Simpan budget</SubmitButton>
                </form>
              </details>
            </li>
          ))}
        </ul>
      </section>

      <section className="card space-y-2">
        <h2 className="section-title">
          <Mascot name="owl" size={32} /> Riwayat
        </h2>
        {b.transactions.length ? (
          <ul className="divide-y-2 divide-dashed divide-neutral-200">
            {b.transactions.map((t) => {
              const cat = b.categories.find((c) => c.id === t.category_id);
              const isIncome = cat?.kind === "pemasukan";
              return (
                <li key={t.id} className="flex items-center gap-3 py-2">
                  <span className="w-14 text-xs text-neutral-500">{prettyDate(t.occurred_on)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{catName.get(t.category_id) ?? "?"}</span>
                    {t.note && <span className="block truncate text-xs text-neutral-500">{t.note}</span>}
                  </span>
                  <span className="font-bold">
                    {isIncome ? "+" : "-"}
                    {rupiah(t.amount)}
                  </span>
                  <form action={deleteTransaction.bind(null, t.id)}>
                    <button className="btn-x" aria-label="Hapus transaksi">×</button>
                  </form>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-neutral-500">Belum ada transaksi di bulan ini.</p>
        )}
      </section>
      </div>
    </>
  );
}
