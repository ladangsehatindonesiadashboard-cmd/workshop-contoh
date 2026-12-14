import Link from "next/link";
import { buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <h1 className="text-3xl font-semibold">Halaman tidak ditemukan</h1>
        <Link href="/dasbor" className={buttonClass("primary", "md", "mt-6")}>Kembali ke dasbor</Link>
      </div>
    </main>
  );
}
