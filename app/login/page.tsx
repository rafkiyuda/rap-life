import { Mascot } from "@/components/Mascot";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Masuk · rap-life" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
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
        <LoginForm linkError={error === "link"} />
      </div>
    </main>
  );
}
