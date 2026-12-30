import { redirect } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { createClient } from "@/lib/supabase/server";
import { ensureSeeded } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  await ensureSeeded(supabase);

  return (
    <>
      <main className="mx-auto max-w-md space-y-4 px-4 pb-32 pt-[max(1.25rem,env(safe-area-inset-top))] sm:max-w-lg">
        {children}
      </main>
      <BottomNav />
    </>
  );
}
