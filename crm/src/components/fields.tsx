import { customerSources, customerStages, priorityLabels, roleLabels, sourceLabels, stageLabels, ticketPriorities, ticketStatuses, ticketStatusLabels, STAGE_COLORS } from "@/lib/labels";
import type { Customer, Deal, PipelineStage, Profile, Tag, Ticket } from "@/lib/types";
import { Field, inputClass } from "@/components/ui";

export function CustomerFields({ customer, profiles, tags }: { customer?: Customer; profiles: Profile[]; tags: Tag[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {customer ? <input type="hidden" name="id" value={customer.id} /> : null}
      <Field label="Nama" className="sm:col-span-2"><input name="name" required defaultValue={customer?.name} className={inputClass} /></Field>
      <Field label="Telepon"><input name="phone" defaultValue={customer?.phone ?? ""} className={inputClass} placeholder="08xxxxxxxxxx" /></Field>
      <Field label="WhatsApp"><input name="whatsappNumber" defaultValue={customer?.whatsappNumber ?? ""} className={inputClass} /></Field>
      <Field label="Email"><input name="email" type="email" defaultValue={customer?.email ?? ""} className={inputClass} /></Field>
      <Field label="Kota"><input name="city" defaultValue={customer?.city ?? ""} className={inputClass} /></Field>
      <Field label="Sumber">
        <select name="source" defaultValue={customer?.source ?? "whatsapp"} className={inputClass}>{customerSources.map((source) => <option key={source} value={source}>{sourceLabels[source]}</option>)}</select>
      </Field>
      <Field label="Tahap">
        <select name="stage" defaultValue={customer?.stage ?? "pengunjung"} className={inputClass}>{customerStages.map((stage) => <option key={stage} value={stage}>{stageLabels[stage]}</option>)}</select>
      </Field>
      <Field label="Pemilik" className="sm:col-span-2">
        <select name="ownerId" defaultValue={customer?.ownerId ?? ""} className={inputClass}>
          <option value="">Belum ditentukan</option>
          {profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.fullName} · {roleLabels[profile.role]}</option>)}
        </select>
      </Field>
      <fieldset className="sm:col-span-2">
        <legend className="mb-2 text-sm font-medium">Label</legend>
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <label key={tag.id} className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-sm">
              <input type="checkbox" name="tagIds" value={tag.id} defaultChecked={customer?.tags.some((item) => item.id === tag.id)} />
              {tag.name}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Label baru" className="sm:col-span-2"><input name="newTagName" className={inputClass} placeholder="Opsional" /></Field>
      <Field label="Catatan" className="sm:col-span-2"><textarea name="notes" rows={3} defaultValue={customer?.notes ?? ""} className={inputClass} /></Field>
    </div>
  );
}

export function DealFields({ deal, customers, stages, profiles, customerId }: { deal?: Deal; customers: { id: string; name: string }[]; stages: PipelineStage[]; profiles: Profile[]; customerId?: string }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {deal ? <input type="hidden" name="id" value={deal.id} /> : null}
      <Field label="Judul" className="sm:col-span-2"><input name="title" required defaultValue={deal?.title} className={inputClass} /></Field>
      <Field label="Pelanggan" className="sm:col-span-2">
        <select name="customerId" required defaultValue={deal?.customerId ?? customerId ?? ""} className={inputClass}>
          <option value="">Pilih pelanggan</option>
          {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
        </select>
      </Field>
      <Field label="Nilai (IDR)"><input name="valueIdr" inputMode="numeric" required defaultValue={deal?.valueIdr ?? ""} className={inputClass} /></Field>
      <Field label="Perkiraan tutup"><input name="expectedCloseDate" type="date" defaultValue={deal?.expectedCloseDate ?? ""} className={inputClass} /></Field>
      <Field label="Tahap">
        <select name="stageId" required defaultValue={deal?.stageId ?? stages[0]?.id} className={inputClass}>{stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}</select>
      </Field>
      <Field label="Pemilik">
        <select name="ownerId" defaultValue={deal?.ownerId ?? ""} className={inputClass}>
          <option value="">Belum ditentukan</option>
          {profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.fullName}</option>)}
        </select>
      </Field>
      <Field label="Catatan" className="sm:col-span-2"><textarea name="notes" rows={3} defaultValue={deal?.notes ?? ""} className={inputClass} /></Field>
    </div>
  );
}

export function TicketFields({ ticket, customers, profiles, customerId }: { ticket?: Ticket; customers: { id: string; name: string }[]; profiles: Profile[]; customerId?: string }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {ticket ? <input type="hidden" name="id" value={ticket.id} /> : null}
      <Field label="Judul" className="sm:col-span-2"><input name="title" required defaultValue={ticket?.title} className={inputClass} /></Field>
      <Field label="Pelanggan" className="sm:col-span-2">
        <select name="customerId" required defaultValue={ticket?.customerId ?? customerId ?? ""} className={inputClass}>
          <option value="">Pilih pelanggan</option>
          {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
        </select>
      </Field>
      <Field label="Status"><select name="status" defaultValue={ticket?.status ?? "baru"} className={inputClass}>{ticketStatuses.map((status) => <option key={status} value={status}>{ticketStatusLabels[status]}</option>)}</select></Field>
      <Field label="Prioritas"><select name="priority" defaultValue={ticket?.priority ?? "sedang"} className={inputClass}>{ticketPriorities.map((priority) => <option key={priority} value={priority}>{priorityLabels[priority]}</option>)}</select></Field>
      <Field label="Penanggung jawab" className="sm:col-span-2">
        <select name="assigneeId" defaultValue={ticket?.assigneeId ?? ""} className={inputClass}>
          <option value="">Belum ditentukan</option>
          {profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.fullName}</option>)}
        </select>
      </Field>
      <Field label="Deskripsi" className="sm:col-span-2"><textarea name="description" rows={4} defaultValue={ticket?.description ?? ""} className={inputClass} /></Field>
    </div>
  );
}

export function FollowUpFields({ customers, deals, profiles, customerId, dealId }: { customers: { id: string; name: string }[]; deals: { id: string; title: string; customerId: string }[]; profiles: Profile[]; customerId?: string; dealId?: string }) {
  const visible = customerId ? deals.filter((deal) => deal.customerId === customerId) : deals;
  return (
    <div className="grid gap-3">
      <Field label="Judul"><input name="title" required className={inputClass} /></Field>
      <Field label="Pelanggan">
        <select name="customerId" required defaultValue={customerId ?? ""} className={inputClass}>
          <option value="">Pilih pelanggan</option>
          {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
        </select>
      </Field>
      <Field label="Deal terkait" hint="Opsional.">
        <select name="dealId" defaultValue={dealId ?? ""} className={inputClass}>
          <option value="">Tidak ada</option>
          {visible.map((deal) => <option key={deal.id} value={deal.id}>{deal.title}</option>)}
        </select>
      </Field>
      <Field label="Jatuh tempo" hint="Waktu dalam WIB."><input name="dueAt" type="datetime-local" required className={inputClass} /></Field>
      <Field label="Penanggung jawab">
        <select name="assigneeId" defaultValue="" className={inputClass}>
          <option value="">Saya</option>
          {profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.fullName}</option>)}
        </select>
      </Field>
      <Field label="Catatan"><textarea name="notes" rows={3} className={inputClass} /></Field>
    </div>
  );
}

export function ColorSelect({ value }: { value?: string }) {
  return (
    <select name="color" defaultValue={value ?? STAGE_COLORS[0]} className={inputClass}>
      {STAGE_COLORS.map((color) => <option key={color} value={color}>{color}</option>)}
    </select>
  );
}
