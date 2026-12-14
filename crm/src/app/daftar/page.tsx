import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { SignupForm } from "@/components/interactive";

export const metadata: Metadata = { title: "Daftar" };

export default function SignupPage() {
  return (
    <AuthShell title="Buat ruang kerja" subtitle="Admin pertama membuat organisasi. Anggota lain bergabung dengan kode undangan.">
      <SignupForm />
      <p className="mt-6 text-sm text-muted">Sudah punya akun? <Link href="/masuk" className="font-semibold text-forest">Masuk</Link></p>
    </AuthShell>
  );
}
