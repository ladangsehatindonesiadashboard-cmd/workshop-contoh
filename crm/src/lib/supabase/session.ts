import type { SupabaseClient } from "@supabase/supabase-js";
import type { Role, SessionUser } from "@/lib/types";

export async function fetchSupabaseSession(supabase: SupabaseClient, userId: string): Promise<SessionUser | null> {
  const { data, error } = await supabase.from("profiles").select("id, organization_id, full_name, email, role, created_at, organizations(name)").eq("id", userId).maybeSingle();
  if (error || !data) return null;
  const row = data as {
    id: string;
    organization_id: string;
    full_name: string;
    email: string;
    role: Role;
    created_at: string;
    organizations: { name: string } | { name: string }[] | null;
  };
  const org = Array.isArray(row.organizations) ? row.organizations[0] : row.organizations;
  if (!org?.name) return null;
  return { id: row.id, organizationId: row.organization_id, fullName: row.full_name, email: row.email, role: row.role, createdAt: row.created_at, organizationName: org.name };
}
