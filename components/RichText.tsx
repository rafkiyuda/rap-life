/**
 * Teks materi sederhana: baris "## Judul" jadi subjudul, "- poin" jadi daftar, baris kosong misahin paragraf.
 * Sengaja bukan Markdown lengkap, biar aman dan gampang diisi dari HP.
 */
export function RichText({ text }: { text: string }) {
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) {
      blocks.push(
        <p key={`p${blocks.length}`} className="whitespace-pre-line text-sm leading-relaxed">
          {para.join("\n")}
        </p>,
      );
      para = [];
    }
    if (list.length) {
      blocks.push(
        <ul key={`u${blocks.length}`} className="space-y-1.5">
          {list.map((l, i) => (
            <li key={i} className="flex gap-2 text-sm leading-relaxed">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-black" />
              <span>{l}</span>
            </li>
          ))}
        </ul>,
      );
      list = [];
    }
  };
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    if (line.startsWith("## ")) {
      flush();
      blocks.push(
        <h3 key={`h${blocks.length}`} className="pt-1 text-base font-black tracking-tight">
          {line.slice(3)}
        </h3>,
      );
    } else if (/^[-•] /.test(line)) {
      if (para.length) flush();
      list.push(line.slice(2));
    } else if (!line.trim()) {
      flush();
    } else {
      if (list.length) flush();
      para.push(line);
    }
  }
  flush();
  return <div className="space-y-2.5">{blocks}</div>;
}
