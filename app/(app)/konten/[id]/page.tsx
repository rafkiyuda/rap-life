import Link from "next/link";
import { notFound } from "next/navigation";
import { Mascot } from "@/components/Mascot";
import { PageHeader } from "@/components/PageHeader";
import { RichText } from "@/components/RichText";
import { StatusPill } from "@/components/StatusPill";
import { SubmitButton } from "@/components/SubmitButton";
import {
  addContentJournal,
  deleteContentJournal,
  deleteContentVideo,
  saveContentVideo,
  setContentStatus,
} from "@/app/actions";
import { JOURNAL_TAGS, KINDS, KIND_LABEL, STATUSES, getContentVideo } from "@/lib/konten";
import { prettyDate, today } from "@/lib/date";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Konten · rap-life" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function KontenDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const { video: v, journal, prev, next } = await getContentVideo(supabase, id);
  if (!v) notFound();

  const statusIdx = STATUSES.findIndex((s) => s.value === v.status);
  const tagLabel = new Map<string, string>(JOURNAL_TAGS.map((t) => [t.value, t.label] as [string, string]));

  return (
    <>
      <PageHeader mascot="fox" kicker={v.code ? `${v.code} · ${KIND_LABEL[v.kind]}` : KIND_LABEL[v.kind]} title="Konten" />

      <div className="flex items-center gap-1.5">
        <Link href="/konten" className="btn-ghost">
          ← Semua video
        </Link>
        <div className="ml-auto flex gap-1">
          {prev && (
            <Link href={`/konten/${prev.id}`} className="btn-ghost" aria-label={`Sebelumnya: ${prev.title}`} title={prev.title}>
              ←
            </Link>
          )}
          {next && (
            <Link href={`/konten/${next.id}`} className="btn-ghost" aria-label={`Berikutnya: ${next.title}`} title={next.title}>
              →
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        {/* Materi */}
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <section className="card space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {v.code && <span className="rounded-md bg-black px-2 py-0.5 text-xs font-black text-white">{v.code}</span>}
              <span className="chip">{KIND_LABEL[v.kind]}</span>
              {v.duration && <span className="chip">⏱ {v.duration}</span>}
              {v.publish_on && <span className="chip">📅 {prettyDate(v.publish_on, true)}</span>}
              <span className="ml-auto">
                <StatusPill status={v.status} />
              </span>
            </div>
            <h2 className="text-2xl font-black leading-tight tracking-tight lg:text-3xl">{v.title}</h2>
            {v.summary && <p className="text-neutral-700">{v.summary}</p>}

            {/* Status produksi */}
            <div>
              <p className="label">Status produksi</p>
              <div className="grid grid-cols-5 gap-1">
                {STATUSES.map((s, i) => (
                  <form key={s.value} action={setContentStatus.bind(null, v.id, s.value)}>
                    <button
                      className={`w-full rounded-2xl border-2 py-1.5 text-center text-[11px] font-black transition active:translate-y-0.5 ${
                        i === statusIdx
                          ? "border-black bg-black text-white shadow-[0_3px_0_#737373]"
                          : i < statusIdx
                            ? "stripes-soft border-black text-black"
                            : "border-neutral-300 text-neutral-500 hover:border-black hover:text-black"
                      }`}
                      aria-pressed={i === statusIdx}
                    >
                      <span className="block text-base leading-none" aria-hidden>
                        {s.emoji}
                      </span>
                      {s.label}
                    </button>
                  </form>
                ))}
              </div>
            </div>
          </section>

          {v.hook && (
            <section className="card-dark space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest text-neutral-400">Hook · 15-30 detik pertama</p>
              <p className="text-xl font-black leading-snug">&ldquo;{v.hook}&rdquo;</p>
            </section>
          )}

          {v.alt_titles.length > 0 && (
            <section className="card space-y-2">
              <h3 className="section-title">
                <Mascot name="cat" size={28} /> Pilihan judul
              </h3>
              <ul className="space-y-1.5">
                {v.alt_titles.map((t) => (
                  <li key={t} className="rounded-2xl border-2 border-black px-3 py-2 text-sm font-semibold">
                    {t}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {v.segments.length > 0 && (
            <section className="card space-y-3">
              <h3 className="section-title">
                <Mascot name="bear" size={28} /> Alur segmen
                <span className="chip ml-auto">{v.segments.length}</span>
              </h3>
              <ol className="relative space-y-3 before:absolute before:bottom-2 before:left-[13px] before:top-2 before:w-0.5 before:bg-black">
                {v.segments.map((s, i) => (
                  <li key={i} className="relative flex gap-3">
                    <span className="z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-black bg-white text-xs font-black">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <p className="font-black leading-snug">
                        {s.title}
                        {s.time && <span className="ml-2 rounded-md bg-neutral-200 px-1.5 py-0.5 font-mono text-[11px] font-bold">{s.time}</span>}
                      </p>
                      {s.detail && <p className="mt-0.5 text-sm text-neutral-700">{s.detail}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {v.concepts.length > 0 && (
            <section className="card space-y-3">
              <h3 className="section-title">
                <Mascot name="owl" size={28} /> Konsep dasar
                <span className="chip ml-auto">teknis · buat non-IT</span>
              </h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {v.concepts.map((k) => (
                  <li key={k.name} className="overflow-hidden rounded-2xl border-2 border-black bg-white shadow-[3px_3px_0_#000]">
                    <p className="bg-black px-3 py-1.5 text-sm font-black text-white">{k.name}</p>
                    <div className="space-y-1.5 p-3 text-sm">
                      {k.tech && <p>{k.tech}</p>}
                      {k.nonit && (
                        <p className="rounded-xl bg-neutral-100 px-2.5 py-1.5 text-neutral-700">
                          <span className="font-bold">Buat non-IT:</span> {k.nonit}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {v.extra && (
            <section className="card space-y-3">
              <h3 className="section-title">
                <Mascot name="penguin" size={28} /> Materi tambahan
              </h3>
              <RichText text={v.extra} />
            </section>
          )}

          <section className="card-soft space-y-2">
            <details>
              <summary className="cursor-pointer font-black">✏️ Edit detail video</summary>
              <form action={saveContentVideo.bind(null, v.id)} className="mt-3 space-y-2">
                <label className="block">
                  <span className="label">Judul</span>
                  <input name="title" defaultValue={v.title} required className="field" />
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <label className="block">
                    <span className="label">Label</span>
                    <input name="code" defaultValue={v.code ?? ""} placeholder="Ep 1" className="field" />
                  </label>
                  <label className="block">
                    <span className="label">Jenis</span>
                    <select name="kind" defaultValue={v.kind} className="field">
                      {KINDS.map((k) => (
                        <option key={k.value} value={k.value}>
                          {k.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="label">Durasi</span>
                    <input name="duration" defaultValue={v.duration ?? ""} className="field" />
                  </label>
                  <label className="block">
                    <span className="label">Urutan</span>
                    <input name="sort" type="number" defaultValue={v.sort} className="field" />
                  </label>
                </div>
                <label className="block">
                  <span className="label">Hook</span>
                  <textarea name="hook" rows={3} defaultValue={v.hook ?? ""} className="field resize-y" />
                </label>
                <label className="block">
                  <span className="label">Pesan utama / hasil akhir</span>
                  <textarea name="summary" rows={2} defaultValue={v.summary ?? ""} className="field resize-y" />
                </label>
                <label className="block">
                  <span className="label">Materi tambahan · ## subjudul, - poin</span>
                  <textarea name="extra" rows={8} defaultValue={v.extra ?? ""} className="field resize-y font-mono text-sm" />
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className="block">
                    <span className="label">Tanggal tayang</span>
                    <input name="publish_on" type="date" defaultValue={v.publish_on ?? ""} className="field" />
                  </label>
                  <label className="block">
                    <span className="label">Link video</span>
                    <input name="video_url" type="url" defaultValue={v.video_url ?? ""} placeholder="https://youtube.com/..." className="field" />
                  </label>
                </div>
                <SubmitButton className="btn w-full">Simpan</SubmitButton>
              </form>
              <form action={deleteContentVideo.bind(null, v.id)} className="mt-3 text-right">
                <button className="text-xs font-bold text-neutral-500 underline hover:text-black">Hapus video ini beserta jurnalnya</button>
              </form>
            </details>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-neutral-600">
              {v.video_url && (
                <a href={v.video_url} target="_blank" rel="noreferrer" className="underline">
                  ▶ Tonton videonya
                </a>
              )}
              {v.source_url && (
                <a href={v.source_url} target="_blank" rel="noreferrer" className="underline">
                  📄 Buka draft materi aslinya
                </a>
              )}
            </div>
          </section>
        </div>

        {/* Jurnal */}
        <div className="min-w-0 space-y-4 lg:sticky lg:top-6">
          <section className="card space-y-3">
            <h2 className="section-title">
              <Mascot name="panda" size={32} /> Jurnal episode
              <span className="chip ml-auto">{journal.length}</span>
            </h2>
            <form action={addContentJournal.bind(null, v.id)} className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {JOURNAL_TAGS.map((t, i) => (
                  <label key={t.value} className="cursor-pointer">
                    <input type="radio" name="tag" value={t.value} defaultChecked={i === 0} className="peer sr-only" />
                    <span className="block rounded-full border-2 border-black px-2.5 py-1 text-xs font-bold peer-checked:bg-black peer-checked:text-white">
                      {t.label}
                    </span>
                  </label>
                ))}
              </div>
              <textarea
                name="body"
                rows={5}
                required
                placeholder="apa yang kepikiran hari ini: ide hook, cerita buat segmen, hasil latihan ngomong, evaluasi habis tayang..."
                className="field resize-y"
              />
              <div className="flex gap-2">
                <input name="written_on" type="date" defaultValue={today()} className="field w-auto flex-1" />
                <SubmitButton className="btn">Simpan</SubmitButton>
              </div>
            </form>
          </section>

          {journal.length ? (
            <ol className="space-y-2.5">
              {journal.map((j) => (
                <li key={j.id} className="rounded-3xl border-2 border-black bg-white p-3.5 shadow-[3px_3px_0_#000]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black">{prettyDate(j.written_on, true)}</span>
                    {j.tag && <span className="chip">{tagLabel.get(j.tag) ?? j.tag}</span>}
                    <form action={deleteContentJournal.bind(null, j.id)} className="ml-auto">
                      <button className="btn-x" aria-label="Hapus catatan">
                        ×
                      </button>
                    </form>
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed">{j.body}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="rounded-3xl border-2 border-dashed border-neutral-400 p-4 text-center text-sm text-neutral-500">
              Belum ada catatan. Tulis yang pertama: apa bagian paling seru dari episode ini?
            </p>
          )}
        </div>
      </div>
    </>
  );
}
