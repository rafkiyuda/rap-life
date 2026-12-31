import { Mascot } from "@/components/Mascot";
import { pinLoginEnabled } from "@/lib/supabase/admin";
import { LoginForm } from "./LoginForm";
import { PinForm } from "./PinForm";

export const metadata = { title: "Masuk · rap-life" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const pin = pinLoginEnabled();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5">
      <div className="flex items-center gap-3">
        <Mascot name="cat" size={64} />
        <div>
          <h1 className="text-3xl font-black tracking-tight">rap-life</h1>
          <p className="text-sm text-neutral-500">bulking, skincare, budget. satu tempat.</p>
        </div>
      </div>
      <div className="card">
        {pin ? (
          <div className="space-y-4">
            <PinForm />
            <details className="rounded-2xl bg-neutral-100 p-3">
              <summary className="cursor-pointer text-sm font-bold">Pakai link email aja</summary>
              <div className="mt-3">
                <LoginForm linkError={error === "link"} />
              </div>
            </details>
          </div>
        ) : (
          <LoginForm linkError={error === "link"} />
        )}
      </div>
    </main>
  );
}
