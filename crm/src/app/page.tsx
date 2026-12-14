import Link from "next/link";
import { isDemoMode } from "@/lib/mode";
import { buttonClass, LeafMark } from "@/components/ui";

export default function HomePage() {
  const demo = isDemoMode();
  return (
    <main>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-3"><LeafMark className="h-10 w-10" /><span className="font-semibold">Ladang Sehat</span></Link>
        <div className="flex gap-2">
          <Link href="/masuk" className={buttonClass("ghost", "sm")}>Masuk</Link>
          <Link href="/daftar" className={buttonClass("primary", "sm")}>Buat ruang kerja</Link>
        </div>
      </header>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-6 lg:grid-cols-2">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-leaf">Ladang Sehat Indonesia</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Penjualan yang tumbuh dari percakapan.</h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-muted">Setiap pelanggan punya satu profil. Chat, deal, dan tiket tinggal di sana, supaya tim tidak kembali ke spreadsheet.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/masuk" className={buttonClass()}>Masuk ke ruang kerja</Link>
            <Link href="/daftar" className={buttonClass("secondary")}>Daftarkan organisasi</Link>
          </div>
          {demo ? <p className="mt-4 text-sm text-muted">Mode demo aktif. Anda bisa masuk tanpa menyiapkan Supabase.</p> : null}
        </div>
        <div className="rounded-[2rem] border border-line bg-[#e7efe4] p-4">
          <p className="text-sm font-semibold">Siti Rahmawati</p>
          <p className="text-xs text-muted">WhatsApp · Pembeli</p>
          <div className="mt-4 space-y-2 text-sm">
            <p className="max-w-[80%] rounded-2xl bg-white px-3 py-2">Pagi Kak, sayur minggu ini boleh ditambah bayam?</p>
            <p className="ml-auto max-w-[80%] rounded-2xl bg-forest px-3 py-2 text-sage">Siap, Bu Siti. Bayam ikut kiriman besok pagi.</p>
            <p className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs">Catatan internal: kuota langganan bulan ini sudah penuh.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
