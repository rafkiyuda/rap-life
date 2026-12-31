import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, { ...options, httpOnly: true, secure: process.env.NODE_ENV === "production" }),
            );
          } catch {
            // Dipanggil dari Server Component: aman diabaikan, proxy.ts yang refresh sesi.
          }
        },
      },
    },
  );
}

/** User yang lagi login, dari JWT yang udah dicek tanda tangannya (tanpa nanya server Auth). */
export async function currentUser(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase.auth.getClaims();
  const c = data?.claims;
  return c?.sub ? { id: c.sub, email: (c.email as string | undefined) ?? null } : null;
}

export async function requireUser() {
  const supabase = await createClient();
  const user = await currentUser(supabase);
  if (!user) throw new Error("Belum login");
  return { supabase, user };
}
