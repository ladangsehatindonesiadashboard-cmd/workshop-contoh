import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "@/lib/actions/auth";
import { formatLongDate } from "@/lib/format";
import { roleLabels } from "@/lib/labels";
import type { NavCounts, SessionUser } from "@/lib/types";
import { cn, Initials, LeafMark } from "@/components/ui";

const links = [
  { href: "/dasbor", label: "Dasbor" },
  { href: "/kotak-masuk", label: "Kotak Masuk", short: "Kotak" },
  { href: "/pelanggan", label: "Pelanggan" },
  { href: "/pipeline", label: "Pipeline" },
  { href: "/tiket", label: "Tiket" },
];

function active(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Shell({ session, pathname, counts, demo, children }: { session: SessionUser; pathname: string; counts: NavCounts; demo: boolean; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      {demo ? <div className="bg-forest px-4 py-2 text-center text-xs text-sage">Mode demo lokal. Pesan tersimpan di aplikasi dan belum terkirim ke WhatsApp.</div> : null}
      <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-dvh flex-col bg-forest text-sage lg:flex">
          <div className="flex items-center gap-3 px-5 py-6">
            <LeafMark className="h-10 w-10" />
            <div><p className="text-base font-semibold text-white">Ladang Sehat</p><p className="text-xs text-sage/80">Ruang kerja tim</p></div>
          </div>
          <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className={cn("flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium", active(pathname, link.href) ? "bg-white/10 text-white" : "hover:bg-white/5")}>
                {link.label}
                <Count href={link.href} counts={counts} />
              </Link>
            ))}
          </nav>
          <div className="border-t border-white/10 p-4">
            <Link href="/pengaturan" className="block rounded-xl px-2 py-2 hover:bg-white/5">
              <p className="text-sm font-semibold text-white">{session.fullName}</p>
              <p className="text-xs text-sage/80">{roleLabels[session.role]} · {session.organizationName}</p>
            </Link>
            <form action={logout} className="mt-2"><button className="px-2 text-sm font-semibold text-white underline-offset-2 hover:underline">Keluar</button></form>
          </div>
        </aside>
        <div className="min-w-0">
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-background/90 px-4 py-3 backdrop-blur lg:px-8">
            <div className="flex items-center gap-3 lg:hidden"><LeafMark className="h-8 w-8" /><p className="text-sm font-semibold">Ladang Sehat</p></div>
            <p className="hidden text-sm text-muted lg:block">{formatLongDate(new Date())}</p>
            <div className="flex items-center gap-3">
              <Link href="/pengaturan" className="text-sm font-semibold text-forest">Pengaturan</Link>
              <form action={logout} className="lg:hidden"><button className="text-sm font-semibold">Keluar</button></form>
              <Initials name={session.fullName} className="hidden h-9 w-9 sm:grid" />
            </div>
          </header>
          <main className="px-4 py-5 pb-24 lg:px-8 lg:py-6 lg:pb-8">{children}</main>
        </div>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-card/95 px-1 py-2 backdrop-blur lg:hidden">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className={cn("flex flex-col items-center text-[11px] font-medium", active(pathname, link.href) ? "text-forest" : "text-muted")}>
            {link.short ?? link.label}
            <Count href={link.href} counts={counts} />
          </Link>
        ))}
      </nav>
    </div>
  );
}

function Count({ href, counts }: { href: string; counts: NavCounts }) {
  const value = href === "/kotak-masuk" ? counts.openConversations : href === "/dasbor" ? counts.dueFollowUps : 0;
  if (!value) return null;
  return <span className="rounded-full bg-turmeric px-1.5 text-[10px] font-semibold text-white">{value}</span>;
}

export function ShellFallback() {
  return <div className="min-h-dvh bg-background p-6"><div className="h-8 w-48 animate-pulse rounded-lg bg-line" /></div>;
}
