"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { pushConfigured, sendPush, type PushSub } from "@/lib/push";

type SubJSON = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

/** Simpan alamat push HP ini (dipanggil pas tombol "Nyalain notifikasi" diklik). */
export async function savePushSubscription(sub: SubJSON, userAgent: string | null): Promise<{ ok: boolean }> {
  const { supabase } = await requireUser();
  const endpoint = sub.endpoint;
  const p256dh = sub.keys?.p256dh;
  const auth = sub.keys?.auth;
  if (!endpoint || !p256dh || !auth || !endpoint.startsWith("https://")) return { ok: false };
  // Endpoint sama = HP yang sama: ganti kuncinya aja.
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  const { error } = await supabase
    .from("push_subscriptions")
    .insert({ endpoint, p256dh, auth, user_agent: userAgent?.slice(0, 300) ?? null });
  return { ok: !error };
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  const { supabase } = await requireUser();
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
}

/** Kirim notifikasi tes ke semua HP yang udah nyalain notifikasi. */
export async function sendTestPush(): Promise<{ ok: boolean; sent: number; error?: string }> {
  const { supabase } = await requireUser();
  if (!pushConfigured()) return { ok: false, sent: 0, error: "Kunci notifikasi (VAPID) belum diatur di server." };
  const { data } = await supabase.from("push_subscriptions").select("id, endpoint, p256dh, auth");
  const subs = (data as (PushSub & { id: string })[] | null) ?? [];
  if (!subs.length) return { ok: false, sent: 0, error: "Belum ada HP yang nyalain notifikasi." };
  let sent = 0;
  let lastError: string | undefined;
  for (const sub of subs) {
    const r = await sendPush(sub, {
      title: "Tes notifikasi rap-life",
      body: "Sip, notifikasinya nyampe. Pengingat jadwal bakal muncul kayak gini.",
      url: "/",
      tag: "rap-life-tes",
    });
    if (r.ok) sent++;
    else {
      lastError = r.error;
      if (r.gone) await supabase.from("push_subscriptions").delete().eq("id", sub.id);
    }
  }
  return { ok: sent > 0, sent, error: sent ? undefined : lastError };
}

/** Nyala/mati pengingat dan jedanya (menit setelah jam jadwal). */
export async function saveReminderSettings(fd: FormData) {
  const { supabase, user } = await requireUser();
  const raw = Number(String(fd.get("reminder_delay_min") ?? "").trim());
  const delay = Number.isFinite(raw) ? Math.min(240, Math.max(0, Math.round(raw))) : 30;
  await supabase
    .from("settings")
    .update({ reminders_on: fd.get("reminders_on") === "on", reminder_delay_min: delay, updated_at: new Date().toISOString() })
    .eq("user_id", user.id);
  revalidatePath("/pengaturan");
}
