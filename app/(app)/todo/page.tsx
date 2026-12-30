import Link from "next/link";
import { CheckItem } from "@/components/CheckItem";
import { Mascot } from "@/components/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { SubmitButton } from "@/components/SubmitButton";
import { addTodo, deleteTodo, toggleTodo } from "@/app/actions";
import { getTodos } from "@/lib/data";
import { hhmm, prettyDate, today } from "@/lib/date";
import { createClient } from "@/lib/supabase/server";
import type { Todo } from "@/lib/types";

export const metadata = { title: "To-do · rap-life" };

const TAGS = ["Ide konten", "Kerja", "Pribadi", "Belanja"];

function when(t: Todo, now: string) {
  const day = t.due_date ? `${t.due_date === now ? "hari ini" : prettyDate(t.due_date)}${t.due_time ? ` · ${hhmm(t.due_time)}` : ""}` : null;
  return [t.tag ? `#${t.tag}` : null, day, t.notes].filter(Boolean).join(" · ") || null;
}

function List({ title, items, now, empty }: { title: string; items: Todo[]; now: string; empty?: string }) {
  if (!items.length && !empty) return null;
  return (
    <section className="card min-w-0 space-y-2">
      <h2 className="section-title">
        {title} <span className="chip ml-auto">{items.length}</span>
      </h2>
      {items.length ? (
        <ul className="space-y-2">
          {items.map((t) => (
            <li key={t.id} className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <CheckItem label={t.title} sub={when(t, now)} checked={t.done} action={toggleTodo.bind(null, t.id, t.done)} />
              </div>
              <form action={deleteTodo.bind(null, t.id)}>
                <button className="btn-x" aria-label="Hapus to-do">×</button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-neutral-500">{empty}</p>
      )}
    </section>
  );
}

export default async function TodoPage({ searchParams }: { searchParams: Promise<{ tag?: string }> }) {
  const { tag } = await searchParams;
  const supabase = await createClient();
  const now = today();
  const res = await getTodos(supabase);
  const ok = res.ok;
  const allTags = [...new Set([...TAGS, ...res.todos.map((t) => t.tag).filter((x): x is string => !!x)])];
  const todos = tag ? res.todos.filter((t) => t.tag === tag) : res.todos;

  if (!ok) {
    return (
      <>
        <PageHeader mascot="hamster" kicker="Biar nggak lupa" title="To-do" />
        <section className="card">
          <p className="font-semibold">Tabel to-do belum ada.</p>
          <p className="text-sm text-neutral-500">Jalanin migration 20261231040000_todos.sql di Supabase dulu.</p>
        </section>
      </>
    );
  }

  const open = todos.filter((t) => !t.done);
  const late = open.filter((t) => t.due_date && t.due_date < now);
  const todayList = open.filter((t) => t.due_date === now);
  const later = open.filter((t) => t.due_date && t.due_date > now);
  const undated = open.filter((t) => !t.due_date);
  const done = todos
    .filter((t) => t.done)
    .sort((a, b) => (b.done_at ?? "").localeCompare(a.done_at ?? ""))
    .slice(0, 10);

  return (
    <>
      <PageHeader mascot="hamster" kicker="Biar nggak lupa" title="To-do" />

      <section className="card-dark space-y-3">
        <h2 className="section-title">
          <Mascot name="hamster" size={32} /> Mau ngapain?
        </h2>
        <form action={addTodo} className="space-y-2">
          <div className="flex gap-2">
            <input name="title" placeholder="ketik terus Enter, misal: beli sunscreen" className="field min-w-0 flex-1 text-black" required autoComplete="off" />
            <SubmitButton className="btn shrink-0 border-white bg-white text-black">Tambah</SubmitButton>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {["", ...TAGS].map((t) => (
              <label key={t || "none"} className="cursor-pointer">
                <input type="radio" name="tag" value={t} defaultChecked={t === (tag ?? "")} className="peer sr-only" />
                <span className="block rounded-full border-2 border-white px-2.5 py-1 text-xs font-bold text-white peer-checked:bg-white peer-checked:text-black">
                  {t || "tanpa tag"}
                </span>
              </label>
            ))}
          </div>
          <details>
            <summary className="cursor-pointer text-xs font-bold text-neutral-400">kasih tanggal, jam, atau catatan (opsional)</summary>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <label className="block">
                <span className="label text-neutral-300">Tanggal</span>
                <input name="due_date" type="date" className="field text-black" />
              </label>
              <label className="block">
                <span className="label text-neutral-300">Jam</span>
                <input name="due_time" type="time" className="field text-black" />
              </label>
              <input name="notes" placeholder="catatan" className="field col-span-2 text-black" />
            </div>
          </details>
        </form>
        <p className="text-xs text-neutral-400">To-do yang ada tanggalnya ikut muncul di kalender (warna coklat).</p>
      </section>

      <nav className="flex flex-wrap gap-1.5" aria-label="Saring tag">
        {[null, ...allTags].map((t) => {
          const active = (t ?? null) === (tag ?? null);
          return (
            <Link
              key={t ?? "semua"}
              href={t ? `/todo?tag=${encodeURIComponent(t)}` : "/todo"}
              className={`rounded-full border-2 border-black px-3 py-1 text-xs font-bold ${active ? "bg-black text-white" : "bg-white hover:bg-neutral-100"}`}
            >
              {t ?? "semua"}
            </Link>
          );
        })}
      </nav>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <List title="Telat" items={late} now={now} />
        <List title="Hari ini" items={todayList} now={now} empty="Nggak ada to-do buat hari ini." />
        <List title="Nanti" items={later} now={now} />
        <List title="Tanpa tanggal" items={undated} now={now} />
        <List title="Udah kelar" items={done} now={now} />
      </div>
    </>
  );
}
