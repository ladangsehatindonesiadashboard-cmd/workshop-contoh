"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { authenticateDemo, registerDemoUser, resetDemoDb } from "@/lib/demo/db";
import { DEMO_COOKIE, isDemoMode } from "@/lib/mode";
import { createClient } from "@/lib/supabase/server";
import { failAction, raiseAction, refreshCrm, type ActionState } from "@/lib/actions/shared";

function cleanEmail(value: FormDataEntryValue | null) {
  return String(value ?? "").trim().toLowerCase();
}

function translateAuth(message: string) {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login") || lower.includes("invalid credentials")) return "Email atau kata sandi salah.";
  if (lower.includes("already registered") || lower.includes("already been registered")) return "Email sudah terdaftar.";
  if (lower.includes("email not confirmed")) return "Email belum dikonfirmasi. Periksa kotak masuk Anda.";
  if (lower.includes("password")) return "Kata sandi minimal 8 karakter.";
  if (lower.includes("kode undangan")) return "Kode undangan tidak valid.";
  if (lower.includes("nama organisasi")) return "Nama organisasi wajib diisi.";
  return "Tidak dapat masuk. Periksa data Anda lalu coba lagi.";
}

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = cleanEmail(formData.get("email"));
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Email dan kata sandi wajib diisi." };
  try {
    if (isDemoMode()) {
      const session = await authenticateDemo(email, password);
      if (!session) return { error: "Email atau kata sandi salah." };
      (await cookies()).set(DEMO_COOKIE, session.id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
      redirect("/dasbor");
    }
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: translateAuth(error.message) };
    redirect("/dasbor");
  } catch (error) {
    return failAction(error);
  }
}

export async function signup(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const fullName = String(formData.get("fullName") ?? "").replace(/\s+/g, " ").trim();
  const email = cleanEmail(formData.get("email"));
  const password = String(formData.get("password") ?? "");
  const mode = String(formData.get("mode") ?? "buat");
  const organizationName = String(formData.get("organizationName") ?? "").trim();
  const inviteCode = String(formData.get("inviteCode") ?? "").trim();
  const role = String(formData.get("role") ?? "sales") === "support" ? "support" : "sales";
  if (fullName.length < 2) return { error: "Nama minimal 2 karakter." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Format email tidak valid." };
  if (password.length < 8) return { error: "Kata sandi minimal 8 karakter." };
  try {
    if (isDemoMode()) {
      const session = await registerDemoUser({ fullName, email, password, organizationName: mode === "gabung" ? undefined : organizationName, inviteCode: mode === "gabung" ? inviteCode : undefined, role });
      (await cookies()).set(DEMO_COOKIE, session.id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
      redirect("/dasbor");
    }
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: mode === "gabung" ? { full_name: fullName, invite_code: inviteCode.toUpperCase(), role } : { full_name: fullName, organization_name: organizationName } },
    });
    if (error) return { error: translateAuth(error.message) };
    if (!data.session) return { error: "Akun dibuat. Periksa email untuk konfirmasi, lalu masuk." };
    redirect("/dasbor");
  } catch (error) {
    return failAction(error);
  }
}

export async function logout() {
  if (isDemoMode()) (await cookies()).delete(DEMO_COOKIE);
  else await (await createClient()).auth.signOut();
  redirect("/masuk");
}

export async function resetDemo() {
  const session = await requireSession();
  if (!isDemoMode()) throw new Error("Reset hanya tersedia di mode demo.");
  if (session.role !== "admin") throw new Error("Hanya admin yang dapat mengatur ulang data demo.");
  try {
    await resetDemoDb();
    refreshCrm();
    redirect("/dasbor");
  } catch (error) {
    raiseAction(error);
  }
}
