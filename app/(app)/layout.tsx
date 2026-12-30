import { redirect } from "next/navigation";
import { BottomNav, SideNav } from "@/components/BottomNav";
import { Mascot } from "@/components/Mascot";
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
      <SideNav>
        <div className="flex items-center gap-2">
          <Mascot name="cat" size={40} />
          <span className="text-xl font-black tracking-tight">rap-life</span>
        </div>
      </SideNav>
      <main className="mx-auto max-w-md space-y-4 px-4 pb-32 pt-[max(1.25rem,env(safe-area-inset-top))] sm:max-w-lg lg:ml-60 lg:max-w-none lg:px-8 lg:pb-10 lg:pt-8 2xl:px-12">
        {children}
      </main>
      <BottomNav />
    </>
  );
}
