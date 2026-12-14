import "server-only";
import { cache } from "react";
import { demoRepository } from "@/lib/demo/repository";
import { isDemoMode } from "@/lib/mode";
import type { CrmRepository } from "@/lib/repository";
import { SupabaseRepository } from "@/lib/supabase/repository";
import { createClient } from "@/lib/supabase/server";

export const crm = cache(async (): Promise<CrmRepository> => {
  if (isDemoMode()) return demoRepository;
  return new SupabaseRepository(await createClient());
});
