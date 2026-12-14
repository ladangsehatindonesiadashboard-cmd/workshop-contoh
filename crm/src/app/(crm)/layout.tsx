import { Suspense } from "react";
import { headers } from "next/headers";
import { requireSession } from "@/lib/auth";
import { crm } from "@/lib/crm";
import { isDemoMode } from "@/lib/mode";
import { Shell, ShellFallback } from "@/components/shell";

export default function CrmLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<ShellFallback />}><Frame>{children}</Frame></Suspense>;
}

async function Frame({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const pathname = (await headers()).get("x-pathname") ?? "";
  const counts = await (await crm()).counts(session.organizationId);
  return <Shell session={session} pathname={pathname} counts={counts} demo={isDemoMode()}>{children}</Shell>;
}
