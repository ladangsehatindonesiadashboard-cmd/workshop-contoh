import { requireSession } from "@/lib/auth";
import { crm } from "@/lib/crm";
import { first, type Search } from "@/lib/search";
import { InboxView } from "@/components/inbox-view";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const session = await requireSession();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <InboxView repo={await crm()} session={session} activeId={id} q={first(query.q)} status={first(query.status)} mine={first(query.milik) === "saya"} />;
}
