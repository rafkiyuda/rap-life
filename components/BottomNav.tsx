"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Hari ini", icon: "M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z" },
  { href: "/bulking", label: "Bulking", icon: "M4 10h2v4H4zM18 10h2v4h-2zM6 8h2v8H6zM16 8h2v8h-2zM8 11h8v2H8z" },
  { href: "/skincare", label: "Skincare", icon: "M12 3c3 4 6 7 6 11a6 6 0 01-12 0c0-4 3-7 6-11z" },
  { href: "/budget", label: "Budget", icon: "M3 7h18v12H3zM3 7l3-3h12l3 3M16 13h2" },
  { href: "/pengaturan", label: "Atur", icon: "M12 9a3 3 0 100 6 3 3 0 000-6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4" },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto mb-3 flex max-w-md justify-between gap-1 rounded-full border-2 border-black bg-white px-2 py-1.5 shadow-[0_4px_0_#000] sm:max-w-lg">
        {ITEMS.map((it) => {
          const active = it.href === "/" ? path === "/" : path.startsWith(it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-full px-2 py-1.5 text-[11px] font-bold transition ${
                active ? "bg-black text-white" : "text-neutral-500 hover:text-black"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
                <path d={it.icon} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {it.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
