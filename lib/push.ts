import webpush from "web-push";

/**
 * Kirim notifikasi ke HP lewat Web Push. Butuh tiga env di server:
 * NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, dan (opsional) VAPID_SUBJECT.
 * Bikin kuncinya sekali pakai: `npx web-push generate-vapid-keys`.
 */

export type PushSub = { id?: string; endpoint: string; p256dh: string; auth: string };

export type PushPayload = {
  title: string;
  body: string;
  /** Halaman yang dibuka pas notifikasinya diklik. */
  url?: string;
  /** Notifikasi dengan tag sama numpuk jadi satu di HP. */
  tag?: string;
};

let ready: boolean | null = null;

export function pushConfigured(): boolean {
  if (ready !== null) return ready;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return (ready = false);
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const subject = process.env.VAPID_SUBJECT || (host ? `https://${host}` : "https://localhost");
  webpush.setVapidDetails(subject, pub, priv);
  return (ready = true);
}

/** ok = terkirim ke layanan push. gone = alamatnya udah nggak berlaku (hapus aja dari database). */
export async function sendPush(sub: PushSub, payload: PushPayload): Promise<{ ok: boolean; gone: boolean; error?: string }> {
  if (!pushConfigured()) return { ok: false, gone: false, error: "VAPID belum diatur" };
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(payload),
      { TTL: 60 * 60, urgency: "high" },
    );
    return { ok: true, gone: false };
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    return { ok: false, gone: status === 404 || status === 410, error: status ? `HTTP ${status}` : String(e) };
  }
}
