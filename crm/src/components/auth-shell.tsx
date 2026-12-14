import Link from "next/link";
import type { ReactNode } from "react";
import { LeafMark } from "@/components/ui";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-forest p-12 text-sage lg:flex lg:flex-col lg:justify-between">
        <Link href="/" className="flex items-center gap-3 text-white"><LeafMark className="h-11 w-11" /><span className="text-lg font-semibold">Ladang Sehat</span></Link>
        <div>
          <p className="text-sm uppercase tracking-[0.18em] text-gold">CRM percakapan</p>
          <h2 className="mt-3 text-4xl font-semibold leading-tight text-white">Satu pelanggan, satu riwayat, satu pipeline.</h2>
        </div>
        <p className="text-xs text-sage/70">Waktu mengikuti Asia/Jakarta.</p>
      </section>
      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </div>
  );
}
