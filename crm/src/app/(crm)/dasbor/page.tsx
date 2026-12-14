import Link from "next/link";
import { completeFollowUpAction } from "@/lib/actions/mutations";
import { requireSession } from "@/lib/auth";
import { crm } from "@/lib/crm";
import { formatDateTime, formatIDR, formatRelative, greeting } from "@/lib/format";
import { channelLabels } from "@/lib/labels";
import { Badge, PageHeader, Panel } from "@/components/ui";

export default async function Page() {
  const session = await requireSession();
  const data = await (await crm()).dashboard(session.organizationId);
  const progress = data.stats.goalTarget > 0 ? Math.min(100, Math.round((data.stats.wonThisMonth / data.stats.goalTarget) * 100)) : 0;
  const cards = [
    ["Pelanggan", String(data.stats.customers), `${data.stats.leads} prospek · ${data.stats.buyers} pembeli`],
    ["Deal terbuka", String(data.stats.openDeals), "Belum menang atau kalah"],
    ["Nilai pipeline", formatIDR(data.stats.pipelineValue), "Deal yang masih berjalan"],
    ["Jatuh tempo", String(data.stats.dueFollowUps), "Hari ini dan yang terlambat"],
  ];
  return (
    <div>
      <PageHeader eyebrow={session.organizationName} title={`${greeting()}, ${session.fullName.split(" ")[0]}`} description="Ringkasan pelanggan, pipeline, dan tindak lanjut." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value, hint]) => (
          <article key={label} className="rounded-3xl border border-line bg-card p-4">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-2 text-2xl font-semibold">{value}</p>
            <p className="mt-1 text-xs text-muted">{hint}</p>
          </article>
        ))}
      </div>
      <Panel className="mt-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Target penjualan bulan ini</h2>
            <p className="text-sm text-muted">Menang {formatIDR(data.stats.wonThisMonth)} dari {data.stats.goalTarget ? formatIDR(data.stats.goalTarget) : "target belum diisi"}</p>
          </div>
          <p className="text-2xl font-semibold text-forest">{progress}%</p>
        </div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-sage"><div className="h-full rounded-full bg-leaf" style={{ width: `${progress}%` }} /></div>
      </Panel>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="text-lg font-semibold">Tindak lanjut jatuh tempo</h2>
          {data.due.length === 0 ? <p className="mt-4 text-sm text-muted">Tidak ada yang jatuh tempo hari ini.</p> : (
            <ul className="mt-4 divide-y divide-line">
              {data.due.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 py-3">
                  <div>
                    <Link href={`/pelanggan/${item.customerId}`} className="font-medium hover:underline">{item.title}</Link>
                    <p className="text-sm text-muted">{item.customerName} · {formatDateTime(item.dueAt)}</p>
                  </div>
                  <div className="text-right">
                    {item.overdue ? <Badge tone="danger">Terlambat</Badge> : <Badge tone="warning">Hari ini</Badge>}
                    <form action={completeFollowUpAction}><input type="hidden" name="id" value={item.id} /><input type="hidden" name="done" value="1" /><button className="mt-2 text-xs font-semibold text-forest">Selesai</button></form>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel>
          <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Percakapan terbaru</h2><Link href="/kotak-masuk" className="text-sm font-semibold text-forest">Buka kotak</Link></div>
          <ul className="mt-4 divide-y divide-line">
            {data.conversations.map((item) => (
              <li key={item.id} className="py-3">
                <Link href={`/kotak-masuk/${item.id}`} className="font-medium hover:underline">{item.customerName}</Link>
                <p className="line-clamp-1 text-sm text-muted">{item.lastMessagePreview ?? "Belum ada pesan"}</p>
                <p className="mt-1 text-xs text-muted">{channelLabels[item.channel]} · {formatRelative(item.lastMessageAt)}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <Panel className="mt-4">
        <h2 className="text-lg font-semibold">Sebaran pipeline</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {data.stages.map((stage) => (
            <div key={stage.id} className="rounded-2xl border border-line p-3">
              <Badge color={stage.color}>{stage.name}</Badge>
              <p className="mt-3 text-lg font-semibold">{formatIDR(stage.value)}</p>
              <p className="text-xs text-muted">{stage.count} deal</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
