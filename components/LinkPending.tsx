"use client";

import { useLinkStatus } from "next/link";

/** Taruh di dalam <Link>: teksnya kedip pelan selagi halaman tujuan lagi diambil, biar kerasa tombolnya kepencet. */
export function LinkPending({ children }: { children: React.ReactNode }) {
  const { pending } = useLinkStatus();
  return <span className={pending ? "animate-pulse opacity-60" : undefined}>{children}</span>;
}
