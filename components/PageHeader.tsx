import Link from "next/link";
import { Mascot, type MascotName } from "./Mascot";

export function PageHeader({
  mascot,
  kicker,
  title,
  children,
}: {
  mascot: MascotName;
  kicker?: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex items-center gap-3 pt-2">
      <Mascot name={mascot} size={56} />
      <div className="min-w-0 flex-1">
        {kicker && <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">{kicker}</p>}
        <h1 className="truncate text-2xl font-black tracking-tight">{title}</h1>
      </div>
      {children}
      <Link
        href="/pengaturan"
        aria-label="Atur"
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-black bg-white lg:hidden"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
          <path
            d="M12 9a3 3 0 100 6 3 3 0 000-6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </Link>
    </header>
  );
}
