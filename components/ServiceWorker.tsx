"use client";

import { useEffect } from "react";

/** Daftarin service worker biar rap-life bisa di-install di HP. Cuma jalan di versi production. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
