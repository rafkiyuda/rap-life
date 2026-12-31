/** Tampil langsung pas pindah menu, selagi data halaman berikutnya diambil. */
export default function Loading() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Lagi ngambil data">
      <div className="flex items-center gap-3 pt-2">
        <div className="h-14 w-14 rounded-full bg-neutral-200" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-24 rounded-full bg-neutral-200" />
          <div className="h-6 w-40 rounded-full bg-neutral-300" />
        </div>
      </div>
      <div className="h-32 rounded-3xl border-2 border-neutral-200 bg-neutral-100" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-24 rounded-3xl border-2 border-neutral-200 bg-neutral-100" />
        <div className="h-24 rounded-3xl border-2 border-neutral-200 bg-neutral-100" />
      </div>
      <div className="h-48 rounded-3xl border-2 border-neutral-200 bg-neutral-100" />
    </div>
  );
}
