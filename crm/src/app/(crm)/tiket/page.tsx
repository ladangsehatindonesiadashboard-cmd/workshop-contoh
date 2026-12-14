import Link from "next/link";
import { createTicketAction } from "@/lib/actions/mutations";
import { requireSession } from "@/lib/auth";
import { crm } from "@/lib/crm";
import { formatDateTime } from "@/lib/format";
import { priorityLabels, ticketPriorities, ticketStatusLabels, ticketStatuses } from "@/lib/labels";
import { first, type Search } from "@/lib/search";
import type { TicketPriority, TicketStatus } from "@/lib/types";
import { TicketFields } from "@/components/fields";
import { FormDialog } from "@/components/interactive";
import { Badge, EmptyState, PageHeader, inputClass } from "@/components/ui";

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const session = await requireSession();
  const params = await searchParams;
  const q = first(params.q);
  const statusValue = first(params.status);
  const priorityValue = first(params.prioritas);
  const status = ticketStatuses.includes(statusValue as TicketStatus) ? (statusValue as TicketStatus) : "";
  const priority = ticketPriorities.includes(priorityValue as TicketPriority) ? (priorityValue as TicketPriority) : "";
  const repo = await crm();
  const [tickets, customers, profiles] = await Promise.all([
    repo.listTickets(session.organizationId, { q, status, priority }),
    repo.listCustomers(session.organizationId, {}),
    repo.listProfiles(session.organizationId),
  ]);
  return (
    <div>
      <PageHeader title="Tiket" description="Keluhan dan permintaan yang tertaut ke pelanggan." action={<FormDialog label="Tiket baru" title="Tiket baru" action={createTicketAction} submitLabel="Simpan tiket"><TicketFields customers={customers} profiles={profiles} /></FormDialog>} />
      <form className="mb-4 grid gap-2 md:grid-cols-[1fr_160px_160px_auto]" action="/tiket">
        <input name="q" defaultValue={q} placeholder="Cari judul atau pelanggan" className={inputClass} />
        <select name="status" defaultValue={status} className={inputClass}><option value="">Semua status</option>{ticketStatuses.map((item) => <option key={item} value={item}>{ticketStatusLabels[item]}</option>)}</select>
        <select name="prioritas" defaultValue={priority} className={inputClass}><option value="">Semua prioritas</option>{ticketPriorities.map((item) => <option key={item} value={item}>{priorityLabels[item]}</option>)}</select>
        <button className="h-11 rounded-xl bg-forest px-4 text-sm font-semibold text-white">Terapkan</button>
      </form>
      {tickets.length === 0 ? <EmptyState title="Tidak ada tiket" body="Saat ada keluhan, catat di sini supaya tidak hilang di percakapan." /> : (
        <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-card">
          {tickets.map((ticket) => (
            <li key={ticket.id}>
              <Link href={`/tiket/${ticket.id}`} className="grid gap-2 px-4 py-4 hover:bg-sage/40 sm:grid-cols-[1fr_auto_auto] sm:items-center">
                <div><p className="font-semibold">{ticket.title}</p><p className="text-sm text-muted">{ticket.customerName} · {ticket.assigneeName ?? "Belum ditugaskan"} · {formatDateTime(ticket.updatedAt)}</p></div>
                <Badge tone={ticket.status === "selesai" ? "sage" : ticket.status === "diproses" ? "info" : "warning"}>{ticketStatusLabels[ticket.status]}</Badge>
                <Badge tone={ticket.priority === "tinggi" ? "danger" : ticket.priority === "sedang" ? "warning" : "muted"}>{priorityLabels[ticket.priority]}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
