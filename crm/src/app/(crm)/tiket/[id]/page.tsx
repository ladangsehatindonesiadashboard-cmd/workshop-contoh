import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteTicketAction, updateTicketAction } from "@/lib/actions/mutations";
import { requireSession } from "@/lib/auth";
import { crm } from "@/lib/crm";
import { formatDateTime } from "@/lib/format";
import { priorityLabels, ticketStatusLabels } from "@/lib/labels";
import { canDeleteTickets } from "@/lib/permissions";
import { TicketFields } from "@/components/fields";
import { ConfirmSubmit, FormDialog } from "@/components/interactive";
import { Badge, PageHeader, Panel } from "@/components/ui";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireSession();
  const repo = await crm();
  const ticket = await repo.getTicket(session.organizationId, id);
  if (!ticket) notFound();
  const [customers, profiles] = await Promise.all([repo.listCustomers(session.organizationId, {}), repo.listProfiles(session.organizationId)]);
  return (
    <div>
      <Link href="/tiket" className="text-sm font-semibold text-forest">Kembali ke tiket</Link>
      <PageHeader title={ticket.title} description={`${ticket.customerName} · diperbarui ${formatDateTime(ticket.updatedAt)}`} />
      <Panel className="max-w-3xl space-y-4">
        <div className="flex gap-2"><Badge>{ticketStatusLabels[ticket.status]}</Badge><Badge tone={ticket.priority === "tinggi" ? "danger" : "warning"}>{priorityLabels[ticket.priority]}</Badge></div>
        <p className="whitespace-pre-wrap text-sm leading-6">{ticket.description || "Tidak ada deskripsi."}</p>
        <p className="text-sm text-muted">Penanggung jawab: {ticket.assigneeName ?? "Belum ditugaskan"}</p>
        <FormDialog label="Ubah tiket" title="Ubah tiket" action={updateTicketAction} variant="secondary"><TicketFields ticket={ticket} customers={customers} profiles={profiles} /></FormDialog>
        <Link href={`/pelanggan/${ticket.customerId}`} className="block text-sm font-semibold text-forest">Buka profil {ticket.customerName}</Link>
        {canDeleteTickets(session.role) ? <ConfirmSubmit action={deleteTicketAction} id={ticket.id} label="Hapus tiket" message="Hapus tiket ini?" /> : null}
      </Panel>
    </div>
  );
}
