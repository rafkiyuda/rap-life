"use client";

import { useEffect, useState } from "react";
import { removePushSubscription, savePushSubscription, sendTestPush } from "@/app/push-actions";

type State = "loading" | "unsupported" | "nokey" | "denied" | "off" | "on";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function keyBytes(base64url: string) {
  const pad = "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function registration() {
  const existing = await navigator.serviceWorker.getRegistration();
  if (existing) return existing;
  await navigator.serviceWorker.register("/sw.js");
  return navigator.serviceWorker.ready;
}

/** Tombol nyalain/matiin notifikasi pengingat di HP atau browser ini. */
export function PushToggle() {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        return setState("unsupported");
      }
      if (!VAPID) return setState("nokey");
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        // Pastikan database juga tau HP ini (misal abis ganti database).
        await savePushSubscription(sub.toJSON(), navigator.userAgent).catch(() => null);
        setState("on");
      } else setState("off");
    })().catch(() => setState("off"));
  }, []);

  async function enable() {
    setBusy(true);
    setMsg(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setState(perm === "denied" ? "denied" : "off");
        return;
      }
      const reg = await registration();
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID) }));
      const res = await savePushSubscription(sub.toJSON(), navigator.userAgent);
      if (!res.ok) {
        setMsg("Gagal nyimpen. Migration pengingat udah dijalanin?");
        return;
      }
      setState("on");
      setMsg("Notifikasi nyala di HP ini.");
    } catch {
      setMsg("Gagal nyalain notifikasi. Coba lagi dari app yang udah di-install.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setMsg(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await sendTestPush();
      setMsg(r.ok ? "Tes dikirim. Cek notifikasi HP kamu." : (r.error ?? "Tes gagal dikirim."));
    } finally {
      setBusy(false);
    }
  }

  if (state === "loading") return <p className="text-sm text-neutral-500">Ngecek notifikasi...</p>;
  if (state === "unsupported")
    return (
      <p className="text-sm text-neutral-500">
        Browser ini nggak bisa nerima notifikasi. Buka rap-life di Chrome HP, terus install ke layar utama.
      </p>
    );
  if (state === "nokey")
    return <p className="text-sm font-semibold">Kunci notifikasi (VAPID) belum diisi di server. Lihat README bagian Pengingat.</p>;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="chip">{state === "on" ? "nyala di HP ini" : state === "denied" ? "diblokir" : "mati di HP ini"}</span>
      </div>
      {state === "denied" ? (
        <p className="text-sm text-neutral-500">
          Notifikasi diblokir. Buka info app rap-life di HP (tekan lama ikonnya → Info app → Notifikasi), nyalain, terus buka halaman ini lagi.
        </p>
      ) : state === "on" ? (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn" onClick={test} disabled={busy}>
            {busy ? "..." : "Kirim tes"}
          </button>
          <button type="button" className="btn-ghost py-2.5" onClick={disable} disabled={busy}>
            Matiin di HP ini
          </button>
        </div>
      ) : (
        <button type="button" className="btn w-full" onClick={enable} disabled={busy}>
          {busy ? "..." : "Nyalain notifikasi di HP ini"}
        </button>
      )}
      {msg && <p className="text-sm font-semibold">{msg}</p>}
    </div>
  );
}
