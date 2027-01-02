"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Hari ini", icon: "M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z" },
  { href: "/bulking", label: "Bulking", icon: "M4 10h2v4H4zM18 10h2v4h-2zM6 8h2v8H6zM16 8h2v8h-2zM8 11h8v2H8z" },
  { href: "/skincare", label: "Skincare", icon: "M12 3c3 4 6 7 6 11a6 6 0 01-12 0c0-4 3-7 6-11z" },
  { href: "/lomba", label: "Lomba", icon: "M8 4h8v5a4 4 0 01-8 0zM8 6H5v1a3 3 0 003 3M16 6h3v1a3 3 0 01-3 3M12 13v4M9 20h6M10 17h4" },
  { href: "/todo", label: "To-do", icon: "M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" },
  { href: "/konten", label: "Konten", icon: "M3 5h18v12H3zM10 8.5l5 2.5-5 2.5zM8 21h8M12 17v4" },
  { href: "/english", label: "English", icon: "M4 5h16v11H9l-5 4zM8 9h8M8 12h5" },
  { href: "/kalender", label: "Kalender", icon: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" },
  { href: "/budget", label: "Budget", icon: "M3 7h18v12H3zM3 7l3-3h12l3 3M16 13h2" },
  { href: "/pengaturan", label: "Atur", icon: "M12 9a3 3 0 100 6 3 3 0 000-6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4" },
];

function useActive() {
  const path = usePathname();
  return (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
}

function NavIcon({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Navigasi bawah, cuma tampil di layar kecil (HP). */
export function BottomNav() {
  const isActive = useActive();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="mx-auto mb-3 flex max-w-md justify-between gap-1 rounded-full border-2 border-black bg-white px-2 py-1.5 shadow-[0_4px_0_#000] sm:max-w-lg">
        {ITEMS.filter((it) => it.href !== "/pengaturan").map((it) => {
          const active = isActive(it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-full px-1 py-1.5 text-[10px] font-bold sm:px-2 sm:text-[11px] transition ${
                active ? "bg-black text-white" : "text-neutral-500 hover:text-black"
              }`}
            >
              <NavIcon d={it.icon} />
              <span className="max-w-full truncate">{it.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** Sidebar kiri, cuma tampil di layar lebar (laptop/desktop). */
export function SideNav({ children }: { children?: React.ReactNode }) {
  const isActive = useActive();
  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r-2 border-black bg-white px-4 py-6 lg:flex">
      {children}
      <nav className="mt-8 flex flex-col gap-1.5">
        {ITEMS.map((it) => {
          const active = isActive(it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`flex items-center gap-3 rounded-2xl border-2 px-3.5 py-2.5 font-bold transition ${
                active
                  ? "border-black bg-black text-white shadow-[3px_3px_0_#737373]"
                  : "border-transparent text-neutral-500 hover:border-black hover:text-black"
              }`}
            >
              <NavIcon d={it.icon} />
              {it.label}
            </Link>
          );
        })}
      </nav>
      <p className="mt-auto text-xs text-neutral-400">bulking · skincare · konten · budget</p>
    </aside>
  );
}
