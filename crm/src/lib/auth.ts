import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { findDemoUser } from "@/lib/demo/db";
import { DEMO_COOKIE, isDemoMode } from "@/lib/mode";
import { createClient } from "@/lib/supabase/server";
import { fetchSupabaseSession } from "@/lib/supabase/session";
import type { SessionUser } from "@/lib/types";

export const getSession = cache(async (): Promise<SessionUser | null> => {
  if (isDemoMode()) {
    const id = (await cookies()).get(DEMO_COOKIE)?.value;
    return id ? findDemoUser(id) : null;
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return fetchSupabaseSession(supabase, data.user.id);
});

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/masuk");
  return session;
}
