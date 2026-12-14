import Link from "next/link";
import { notFound } from "next/navigation";
import { createConversationAction, createDealAction, createFollowUpAction, createTicketAction, deleteCustomerAction, updateCustomerAction, updateCustomerStageAction, completeFollowUpAction } from "@/lib/actions/mutations";
import { requireSession } from "@/lib/auth";
import { crm } from "@/lib/crm";
import { formatDateTime, formatIDR, whatsappHref } from "@/lib/format";
import { activityLabels, channelLabels, channels, priorityLabels, sourceLabels, stageLabels, ticketStatusLabels } from "@/lib/labels";
import { canDeleteCustomers, canManageDeals } from "@/lib/permissions";
import { CustomerFields, DealFields, FollowUpFields, TicketFields } from "@/components/fields";
import { ConfirmSubmit, FormDialog, InstantForm, NoteForm } from "@/components/interactive";
import { Badge, PageHeader, Panel, inputClass } from "@/components/ui";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireSession();
  const repo = await crm();
  const customer = await repo.getCustomer(session.organizationId, id);
  if (!customer) notFound();
  const [activities, deals, tickets, followUps, conversations, profiles, tags, stages] = await Promise.all([
    repo.listActivities(session.organizationId, id),
    repo.listDeals(session.organizationId, { customerId: id }),
    repo.listTickets(session.organizationId, { customerId: id }),
    repo.listFollowUps(session.organizationId, { customerId: id, scope: "semua" }),
    repo.listConversations(session.organizationId, { customerId: id }),
    repo.listProfiles(session.organizationId),
    repo.listTags(session.organizationId),
    repo.listStages(session.organizationId),
  ]);
  const options = [{ id: customer.id, name: customer.name }];
  return (
    <div>
      <Link href="/pelanggan" className="text-sm font-semibold text-forest">Kembali ke pelanggan</Link>
      <PageHeader title={customer.name} description={[customer.city, sourceLabels[customer.source], customer.ownerName ?? "Tanpa pemilik"].filter(Boolean).join(" · ")} action={
        <div className="flex flex-wrap gap-2">
          <FormDialog label="Ubah profil" title="Ubah profil" action={updateCustomerAction} variant="secondary"><CustomerFields customer={customer} profiles={profiles} tags={tags} /></FormDialog>
          <FormDialog label="Percakapan" title="Percakapan baru" action={createConversationAction} variant="secondary" submitLabel="Buat">
            <input type="hidden" name="customerId" value={customer.id} />
            <label className="block text-sm"><span className="mb-1.5 block font-medium">Kanal</span>
              <select name="channel" className={inputClass} defaultValue="in_app">{channels.map((channel) => <option key={channel} value={channel}>{channelLabels[channel]}</option>)}</select>
              <span className="mt-1 block text-xs text-muted">WhatsApp dicatat di aplikasi. Pengiriman ke WhatsApp Business belum aktif.</span>
            </label>
            <label className="mt-3 block text-sm"><span className="mb-1.5 block font-medium">Subjek</span><input name="subject" className={inputClass} /></label>
          </FormDialog>
        </div>
      } />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <InstantForm action={updateCustomerStageAction}>
          <input type="hidden" name="id" value={customer.id} />
          <select name="stage" defaultValue={customer.stage} className={inputClass}>{Object.entries(stageLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        </InstantForm>
        {customer.tags.map((tag) => <Badge key={tag.id} color={tag.color}>{tag.name}</Badge>)}
        {customer.whatsappNumber ? <a className="text-sm font-semibold text-forest" href={whatsappHref(customer.whatsappNumber)} target="_blank" rel="noreferrer">WhatsApp {customer.whatsappNumber}</a> : null}
        {customer.email ? <a className="text-sm text-forest" href={`mailto:${customer.email}`}>{customer.email}</a> : null}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <Panel>
          <h2 className="text-lg font-semibold">Linimasa</h2>
          <div className="mt-4"><NoteForm customerId={customer.id} /></div>
          <ol className="mt-5 space-y-4">
            {activities.map((activity) => (
              <li key={activity.id} className="border-l-2 border-sage pl-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-leaf">{activityLabels[activity.type]}</p>
                <p className="font-medium">{activity.title}</p>
                {activity.body ? <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{activity.body}</p> : null}
                <p className="mt-1 text-xs text-muted">{activity.actorName ?? "Sistem"} · {formatDateTime(activity.createdAt)}</p>
              </li>
            ))}
          </ol>
        </Panel>
        <div className="space-y-4">
          <Panel>
            <div className="flex items-center justify-between"><h2 className="font-semibold">Deal</h2>{canManageDeals(session.role) ? <FormDialog label="Deal baru" title="Deal baru" action={createDealAction} variant="secondary"><DealFields customers={options} stages={stages} profiles={profiles} customerId={customer.id} /></FormDialog> : null}</div>
            <ul className="mt-3 space-y-2">{deals.map((deal) => <li key={deal.id} className="rounded-2xl border border-line p-3"><p className="font-medium">{deal.title}</p><p className="text-sm text-muted">{formatIDR(deal.valueIdr)} · {deal.stageName}</p></li>)}{deals.length === 0 ? <li className="text-sm text-muted">Belum ada deal.</li> : null}</ul>
          </Panel>
          <Panel>
            <div className="flex items-center justify-between"><h2 className="font-semibold">Tiket</h2><FormDialog label="Tiket baru" title="Tiket baru" action={createTicketAction} variant="secondary"><TicketFields customers={options} profiles={profiles} customerId={customer.id} /></FormDialog></div>
            <ul className="mt-3 space-y-2">{tickets.map((ticket) => <li key={ticket.id}><Link href={`/tiket/${ticket.id}`} className="block rounded-2xl border border-line p-3"><p className="font-medium">{ticket.title}</p><p className="text-sm text-muted">{ticketStatusLabels[ticket.status]} · {priorityLabels[ticket.priority]}</p></Link></li>)}</ul>
          </Panel>
          <Panel>
            <div className="flex items-center justify-between"><h2 className="font-semibold">Tindak lanjut</h2><FormDialog label="Ingatkan" title="Tindak lanjut" action={createFollowUpAction} variant="secondary"><FollowUpFields customers={options} deals={deals} profiles={profiles} customerId={customer.id} /></FormDialog></div>
            <ul className="mt-3 space-y-2">
              {followUps.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
                  <div><p className={item.completedAt ? "text-muted line-through" : "font-medium"}>{item.title}</p><p className="text-xs text-muted">{formatDateTime(item.dueAt)}</p></div>
                  <form action={completeFollowUpAction}><input type="hidden" name="id" value={item.id} /><input type="hidden" name="done" value={item.completedAt ? "0" : "1"} /><button className="text-xs font-semibold text-forest">{item.completedAt ? "Buka lagi" : "Selesai"}</button></form>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <h2 className="font-semibold">Percakapan</h2>
            <ul className="mt-3 space-y-2">{conversations.map((item) => <li key={item.id}><Link href={`/kotak-masuk/${item.id}`} className="block rounded-2xl border border-line p-3"><p className="font-medium">{item.subject ?? channelLabels[item.channel]}</p><p className="text-sm text-muted">{item.lastMessagePreview ?? "Belum ada pesan"}</p></Link></li>)}</ul>
          </Panel>
          {canDeleteCustomers(session.role) ? <ConfirmSubmit action={deleteCustomerAction} id={customer.id} label="Hapus pelanggan" message="Hapus pelanggan ini beserta deal, tiket, dan percakapannya?" /> : null}
        </div>
      </div>
    </div>
  );
}
