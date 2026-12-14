import Link from "next/link";
import { notFound } from "next/navigation";
import { createConversationAction, updateConversationAction } from "@/lib/actions/mutations";
import { formatRelative, formatTime } from "@/lib/format";
import { channelLabels, channels, conversationStatusLabels, conversationStatuses } from "@/lib/labels";
import type { CrmRepository } from "@/lib/repository";
import type { ConversationStatus, SessionUser } from "@/lib/types";
import { Composer, FormDialog, InstantForm } from "@/components/interactive";
import { EmptyState, Initials, cn, inputClass } from "@/components/ui";

export async function InboxView({ repo, session, activeId, q, status, mine }: { repo: CrmRepository; session: SessionUser; activeId: string | null; q: string; status: string; mine: boolean }) {
  const statusFilter: ConversationStatus | "" = (conversationStatuses as readonly string[]).includes(status) ? (status as ConversationStatus) : "";
  const [items, customers, profiles] = await Promise.all([
    repo.listConversations(session.organizationId, { q, status: statusFilter, assigneeId: mine ? session.id : "" }),
    repo.listCustomers(session.organizationId, {}),
    repo.listProfiles(session.organizationId),
  ]);
  const active = activeId ? await repo.getConversation(session.organizationId, activeId) : null;
  if (activeId && !active) notFound();
  return (
    <div className="grid h-[calc(100dvh-8.5rem)] min-h-[32rem] overflow-hidden rounded-3xl border border-line bg-card lg:grid-cols-[320px_minmax(0,1fr)]">
      <section className={cn("min-h-0 flex-col border-line", activeId ? "hidden lg:flex lg:border-r" : "flex")}>
        <div className="space-y-2 border-b border-line p-3">
          <div className="flex items-center justify-between"><h1 className="text-lg font-semibold">Kotak masuk</h1>
            <FormDialog label="Baru" title="Percakapan baru" action={createConversationAction} variant="secondary" submitLabel="Buat">
              <label className="block text-sm"><span className="mb-1.5 block font-medium">Pelanggan</span>
                <select name="customerId" required className={inputClass} defaultValue=""><option value="">Pilih pelanggan</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select>
              </label>
              <label className="mt-3 block text-sm"><span className="mb-1.5 block font-medium">Kanal</span>
                <select name="channel" className={inputClass} defaultValue="in_app">{channels.map((channel) => <option key={channel} value={channel}>{channelLabels[channel]}</option>)}</select>
              </label>
              <label className="mt-3 block text-sm"><span className="mb-1.5 block font-medium">Subjek</span><input name="subject" className={inputClass} /></label>
            </FormDialog>
          </div>
          <form action="/kotak-masuk" className="grid grid-cols-2 gap-2">
            <input name="q" defaultValue={q} placeholder="Cari" className={cn(inputClass, "col-span-2")} />
            <select name="status" defaultValue={statusFilter} className={inputClass}><option value="">Semua status</option>{conversationStatuses.map((item) => <option key={item} value={item}>{conversationStatusLabels[item]}</option>)}</select>
            <select name="milik" defaultValue={mine ? "saya" : ""} className={inputClass}><option value="">Semua tim</option><option value="saya">Milik saya</option></select>
            <button className="col-span-2 h-9 rounded-xl bg-forest text-sm font-semibold text-white">Terapkan</button>
          </form>
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {items.length === 0 ? <li className="p-4 text-sm text-muted">Tidak ada percakapan.</li> : null}
          {items.map((item) => (
            <li key={item.id}><Link href={`/kotak-masuk/${item.id}`} className={cn("flex gap-3 border-b border-line px-3 py-3", item.id === activeId && "bg-sage/60")}>
              <Initials name={item.customerName} className="h-9 w-9" />
              <div className="min-w-0"><div className="flex justify-between gap-2"><p className="truncate font-semibold">{item.customerName}</p><span className="text-[11px] text-muted">{formatRelative(item.lastMessageAt)}</span></div><p className="line-clamp-2 text-sm text-muted">{item.lastMessagePreview ?? "Belum ada pesan"}</p><p className="mt-1 text-[11px] text-muted">{channelLabels[item.channel]}</p></div>
            </Link></li>
          ))}
        </ul>
      </section>
      <section className={cn("min-h-0 flex-col", active ? "flex" : "hidden lg:flex")}>
        {active ? (
          <>
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
              <div><Link href={`/pelanggan/${active.customerId}`} className="font-semibold hover:underline">{active.customerName}</Link><p className="text-xs text-muted">{channelLabels[active.channel]} · {active.subject ?? "Tanpa subjek"}</p></div>
              <div className="flex flex-wrap gap-2">
                <Link href="/kotak-masuk" className="text-sm font-semibold text-forest lg:hidden">Daftar</Link>
                <InstantForm action={updateConversationAction}><input type="hidden" name="id" value={active.id} /><select name="status" defaultValue={active.status} className={inputClass}>{conversationStatuses.map((item) => <option key={item} value={item}>{conversationStatusLabels[item]}</option>)}</select></InstantForm>
                <InstantForm action={updateConversationAction}><input type="hidden" name="id" value={active.id} /><select name="assigneeId" defaultValue={active.assigneeId ?? ""} className={inputClass}><option value="">Tanpa pemilik</option>{profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.fullName}</option>)}</select></InstantForm>
              </div>
            </header>
            {active.channel !== "in_app" ? <p className="bg-gold/40 px-4 py-2 text-xs leading-5">Kanal {channelLabels[active.channel]} disimpan di sini. Pesan belum dikirim ke penyedia eksternal.</p> : null}
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-[#e7efe4] px-4 py-4">
              {active.messages.map((message) => message.isInternalNote ? (
                <div key={message.id} className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
                  <p className="text-xs font-semibold text-warning">Catatan internal · {message.senderName}</p>
                  <p className="mt-1 whitespace-pre-wrap">{message.body}</p>
                  <p className="mt-1 text-[11px] text-muted">{formatTime(message.createdAt)}</p>
                </div>
              ) : (
                <div key={message.id} className={cn("flex", message.senderType === "agent" ? "justify-end" : "justify-start")}>
                  <div className={cn("max-w-[80%] rounded-2xl px-3 py-2 text-sm", message.senderType === "agent" ? "bg-forest text-sage" : "bg-white")}>
                    <p className="text-[11px] opacity-70">{message.senderName ?? "Pelanggan"}</p>
                    <p className="mt-1 whitespace-pre-wrap">{message.body}</p>
                    <p className="mt-1 text-[11px] opacity-70">{formatTime(message.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
            <Composer conversationId={active.id} />
          </>
        ) : <div className="grid flex-1 place-items-center p-6"><EmptyState title="Pilih percakapan" body="Utas menempel ke profil pelanggan. Catatan internal hanya terlihat oleh tim." /></div>}
      </section>
    </div>
  );
}
