import type { Metadata } from "next";
import Link from "next/link";
import { isDemoMode } from "@/lib/mode";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/interactive";

export const metadata: Metadata = { title: "Masuk" };

export default function LoginPage() {
  return (
    <AuthShell title="Masuk" subtitle="Gunakan email tim untuk membuka pelanggan, percakapan, dan pipeline.">
      <LoginForm demo={isDemoMode()} />
      <p className="mt-6 text-sm text-muted">Belum punya organisasi? <Link href="/daftar" className="font-semibold text-forest">Daftar</Link></p>
    </AuthShell>
  );
}
