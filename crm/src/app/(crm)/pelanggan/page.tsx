import Link from "next/link";
import { createCustomerAction } from "@/lib/actions/mutations";
import { requireSession } from "@/lib/auth";
import { crm } from "@/lib/crm";
import { customerStages, sourceLabels, stageLabels } from "@/lib/labels";
import { first, type Search } from "@/lib/search";
import type { CustomerStage } from "@/lib/types";
import { CustomerFields } from "@/components/fields";
import { FormDialog } from "@/components/interactive";
import { Badge, EmptyState, Initials, PageHeader, inputClass } from "@/components/ui";

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const session = await requireSession();
  const params = await searchParams;
  const q = first(params.q);
  const tahap = first(params.tahap);
  const pemilik = first(params.pemilik);
  const label = first(params.label);
  const stage = customerStages.includes(tahap as CustomerStage) ? (tahap as CustomerStage) : "";
  const repo = await crm();
  const [customers, profiles, tags] = await Promise.all([
    repo.listCustomers(session.organizationId, { q, stage, ownerId: pemilik, tagId: label }),
    repo.listProfiles(session.organizationId),
    repo.listTags(session.organizationId),
  ]);
  const filtering = Boolean(q || stage || pemilik || label);
  return (
    <div>
      <PageHeader title="Pelanggan" description="Satu profil untuk setiap orang: kontak, tahap, pemilik, dan label." action={<FormDialog label="Pelanggan baru" title="Pelanggan baru" action={createCustomerAction} submitLabel="Simpan pelanggan"><CustomerFields profiles={profiles} tags={tags} /></FormDialog>} />
      <form className="mb-4 grid gap-2 md:grid-cols-[1fr_160px_180px_160px_auto]" action="/pelanggan">
        <input name="q" defaultValue={q} placeholder="Cari nama, telepon, atau kota" className={inputClass} />
        <select name="tahap" defaultValue={stage} className={inputClass}><option value="">Semua tahap</option>{customerStages.map((item) => <option key={item} value={item}>{stageLabels[item]}</option>)}</select>
        <select name="pemilik" defaultValue={pemilik} className={inputClass}><option value="">Semua pemilik</option>{profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.fullName}</option>)}</select>
        <select name="label" defaultValue={label} className={inputClass}><option value="">Semua label</option>{tags.map((tag) => <option key={tag.id} value={tag.id}>{tag.name}</option>)}</select>
        <button className="h-11 rounded-xl bg-forest px-4 text-sm font-semibold text-white">Terapkan</button>
      </form>
      {customers.length === 0 ? <EmptyState title={filtering ? "Tidak ada hasil" : "Belum ada pelanggan"} body={filtering ? "Ubah filter untuk melihat pelanggan lain." : "Tambahkan pelanggan dari kunjungan, WhatsApp, atau situs."} action={filtering ? <Link href="/pelanggan" className="text-sm font-semibold text-forest">Atur ulang</Link> : null} /> : (
        <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-card">
          {customers.map((customer) => (
            <li key={customer.id}>
              <Link href={`/pelanggan/${customer.id}`} className="flex items-start gap-3 px-4 py-4 hover:bg-sage/40">
                <Initials name={customer.name} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{customer.name}</p><Badge tone={customer.stage === "pembeli" ? "sage" : customer.stage === "prospek" ? "warning" : "muted"}>{stageLabels[customer.stage]}</Badge></div>
                  <p className="mt-1 text-sm text-muted">{[customer.city, sourceLabels[customer.source], customer.ownerName ?? "Tanpa pemilik"].filter(Boolean).join(" · ")}</p>
                  <div className="mt-2 flex flex-wrap gap-1">{customer.tags.map((tag) => <Badge key={tag.id} color={tag.color}>{tag.name}</Badge>)}</div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
