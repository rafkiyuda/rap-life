import Link from "next/link";
import { Mascot } from "@/components/Mascot";
import { StatusPill } from "@/components/StatusPill";
import { PageHeader } from "@/components/PageHeader";
import { SubmitButton } from "@/components/SubmitButton";
import { addContentVideo } from "@/app/actions";
import { KINDS, KIND_LABEL, STATUSES, getContentList, isKind } from "@/lib/konten";
import { prettyDate } from "@/lib/date";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Konten · rap-life" };

export default async function KontenPage({ searchParams }: { searchParams: Promise<{ jenis?: string }> }) {
  const { jenis } = await searchParams;
  const filter = jenis && isKind(jenis) ? jenis : null;
  const supabase = await createClient();
  const c = await getContentList(supabase);

  if (!c.ok) {
    return (
      <>
        <PageHeader mascot="fox" kicker="YouTube · vibe coding" title="Konten" />
        <section className="card">
          <p className="font-semibold">Tabel konten belum ada.</p>
          <p className="text-sm text-neutral-500">Jalanin migration 20270102020000_content.sql di Supabase dulu.</p>
        </section>
      </>
    );
  }

  const shown = filter ? c.videos.filter((v) => v.kind === filter) : c.videos;
  const kindsPresent = KINDS.filter((k) => c.videos.some((v) => v.kind === k.value));
  const nextUp = c.videos.find((v) => v.status !== "tayang");
  const live = c.byStatus.tayang;

  return (
    <>
      <PageHeader mascot="fox" kicker="YouTube · vibe coding" title="Konten" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Pipeline */}
        <section className="card-dark space-y-4 lg:col-span-2">
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">Dari ide jadi app yang dipakai orang</p>
              <p className="mt-1 text-5xl font-black leading-none">
                {live}
                <span className="ml-1 text-lg text-neutral-500">/ {c.videos.length} tayang</span>
              </p>
              <p className="mt-2 text-sm text-neutral-300">
                {nextUp ? (
                  <>
                    Berikutnya:{" "}
                    <Link href={`/konten/${nextUp.id}`} className="font-bold text-white underline decoration-2 underline-offset-4">
                      {nextUp.code ? `${nextUp.code} · ` : ""}
                      {nextUp.title}
                    </Link>
                  </>
                ) : c.videos.length ? (
                  "Semua udah tayang. Saatnya ide baru!"
                ) : (
                  "Belum ada video. Tambah ide pertama di bawah."
                )}
              </p>
            </div>
            <Mascot name="fox" size={72} />
          </div>
          <ol className="grid grid-cols-5 gap-1.5 text-center">
            {STATUSES.map((s, i) => (
              <li key={s.value} className="relative">
                <div
                  className={`rounded-2xl border-2 py-2 ${
                    c.byStatus[s.value] ? "border-white bg-white text-black" : "border-neutral-700 text-neutral-500"
                  }`}
                >
                  <p className="text-lg leading-none" aria-hidden>
                    {s.emoji}
                  </p>
                  <p className="mt-1 text-xl font-black leading-none">{c.byStatus[s.value]}</p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wider">{s.label}</p>
                </div>
                {i < STATUSES.length - 1 && (
                  <span aria-hidden className="absolute -right-1.5 top-1/2 z-10 -translate-y-1/2 text-xs font-black text-neutral-500">
                    ›
                  </span>
                )}
              </li>
            ))}
          </ol>
        </section>

        {/* Tambah */}
        <section className="card-soft space-y-2">
          <h2 className="section-title">
            <Mascot name="bunny" size={32} /> Ide baru
            <span className="chip ml-auto">{c.totalNotes} catatan</span>
          </h2>
          <p className="text-sm text-neutral-600">Kepikiran video baru? Catat judulnya dulu, materinya nyusul.</p>
          <form action={addContentVideo} className="space-y-2">
            <input name="title" required placeholder="judul kerja video" className="field" />
            <div className="grid grid-cols-2 gap-2">
              <select name="kind" defaultValue="seri" className="field">
                {KINDS.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label}
                  </option>
                ))}
              </select>
              <input name="duration" placeholder="15 menit" className="field" />
            </div>
            <textarea name="hook" rows={2} placeholder="hook 15 detik pertama (opsional)" className="field resize-y" />
            <SubmitButton className="btn w-full">Tambah ide</SubmitButton>
          </form>
        </section>
      </div>

      {/* Filter */}
      {kindsPresent.length > 1 && (
        <nav className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" aria-label="Filter jenis video">
          <Link href="/konten" className={filter ? "btn-ghost shrink-0" : "btn-ghost shrink-0 bg-black! text-white!"}>
            Semua · {c.videos.length}
          </Link>
          {kindsPresent.map((k) => (
            <Link
              key={k.value}
              href={`/konten?jenis=${k.value}`}
              className={filter === k.value ? "btn-ghost shrink-0 bg-black! text-white!" : "btn-ghost shrink-0"}
            >
              {k.label} · {c.videos.filter((v) => v.kind === k.value).length}
            </Link>
          ))}
        </nav>
      )}

      {/* Daftar video */}
      {shown.length ? (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((v) => {
            const notes = c.notes.get(v.id) ?? 0;
            const dark = v.kind === "opini";
            return (
              <li key={v.id}>
                <Link
                  href={`/konten/${v.id}`}
                  className={`group flex h-full flex-col gap-2 rounded-3xl border-2 border-black p-4 transition hover:-translate-y-0.5 ${
                    dark ? "bg-black text-white shadow-[4px_4px_0_#737373]" : "bg-white shadow-[4px_4px_0_#000]"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    {v.code && (
                      <span className={`rounded-md px-2 py-0.5 text-xs font-black ${dark ? "bg-white text-black" : "bg-black text-white"}`}>
                        {v.code}
                      </span>
                    )}
                    <span className={`text-[11px] font-bold uppercase tracking-wider ${dark ? "text-neutral-400" : "text-neutral-500"}`}>
                      {KIND_LABEL[v.kind]}
                    </span>
                    <span className="ml-auto">
                      <StatusPill status={v.status} dark={dark} />
                    </span>
                  </div>
                  <h2 className="text-lg font-black leading-snug tracking-tight">{v.title}</h2>
                  {v.hook && (
                    <p className={`line-clamp-3 text-sm italic ${dark ? "text-neutral-300" : "text-neutral-600"}`}>&ldquo;{v.hook}&rdquo;</p>
                  )}
                  <div className={`mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs font-bold ${dark ? "text-neutral-400" : "text-neutral-500"}`}>
                    {v.duration && <span>⏱ {v.duration}</span>}
                    {v.segments.length > 0 && <span>{v.segments.length} segmen</span>}
                    <span>📓 {notes} catatan</span>
                    {v.publish_on && <span>📅 {prettyDate(v.publish_on)}</span>}
                    <span className="ml-auto transition group-hover:translate-x-0.5" aria-hidden>
                      →
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <section className="card text-sm text-neutral-500">Belum ada video di sini.</section>
      )}
    </>
  );
}
