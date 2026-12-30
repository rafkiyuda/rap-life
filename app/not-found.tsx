import Link from "next/link";
import { Mascot } from "@/components/Mascot";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-5 text-center">
      <Mascot name="owl" size={96} />
      <p className="text-6xl font-black">404</p>
      <p className="text-neutral-500">Halaman ini nggak ada.</p>
      <Link href="/" className="btn">
        Balik ke Hari ini
      </Link>
    </main>
  );
}
