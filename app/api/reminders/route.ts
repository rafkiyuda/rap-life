import { timingSafeEqual } from "node:crypto";
import { runReminders } from "@/lib/reminders";

export const dynamic = "force-dynamic";

/** Dipanggil pg_cron (Supabase) tiap 5 menit dengan header Authorization: Bearer <CRON_SECRET>. */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const got = request.headers.get("authorization") ?? "";
  const want = `Bearer ${secret ?? ""}`;
  const a = Buffer.from(got);
  const b = Buffer.from(want);
  if (!secret || a.length !== b.length || !timingSafeEqual(a, b)) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const result = await runReminders();
  return Response.json(result, { status: result.ok ? 200 : 500 });
}
