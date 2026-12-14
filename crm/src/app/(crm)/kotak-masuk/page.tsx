import { requireSession } from "@/lib/auth";
import { crm } from "@/lib/crm";
import { first, type Search } from "@/lib/search";
import { InboxView } from "@/components/inbox-view";

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const session = await requireSession();
  const params = await searchParams;
  return <InboxView repo={await crm()} session={session} activeId={null} q={first(params.q)} status={first(params.status)} mine={first(params.milik) === "saya"} />;
}
