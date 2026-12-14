import Link from "next/link";
import { createDealAction } from "@/lib/actions/mutations";
import { requireSession } from "@/lib/auth";
import { crm } from "@/lib/crm";
import { canManageDeals } from "@/lib/permissions";
import { first, type Search } from "@/lib/search";
import { DealFields } from "@/components/fields";
import { FormDialog } from "@/components/interactive";
import { PipelineBoard } from "@/components/pipeline-board";
import { EmptyState, PageHeader, cn, inputClass } from "@/components/ui";

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const session = await requireSession();
  const params = await searchParams;
  const q = first(params.q);
  const pemilik = first(params.pemilik);
  const view = first(params.tampilan) === "tabel" ? "tabel" : "papan";
  const repo = await crm();
  const [deals, stages, customers, profiles] = await Promise.all([
    repo.listDeals(session.organizationId, { q, ownerId: pemilik }),
    repo.listStages(session.organizationId),
    repo.listCustomers(session.organizationId, {}),
    repo.listProfiles(session.organizationId),
  ]);
  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (pemilik) query.set("pemilik", pemilik);
  const canEdit = canManageDeals(session.role);
  return (
    <div>
      <PageHeader title="Pipeline" description="Pantau deal dari baru sampai menang. Nilai dalam rupiah." action={canEdit ? <FormDialog label="Deal baru" title="Deal baru" action={createDealAction} submitLabel="Simpan deal"><DealFields customers={customers} stages={stages} profiles={profiles} /></FormDialog> : <p className="text-sm text-muted">Peran dukungan dapat melihat pipeline.</p>} />
      <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <form className="grid flex-1 gap-2 sm:grid-cols-[1fr_200px_auto]" action="/pipeline">
          <input type="hidden" name="tampilan" value={view} />
          <input name="q" defaultValue={q} placeholder="Cari deal atau pelanggan" className={inputClass} />
          <select name="pemilik" defaultValue={pemilik} className={inputClass}><option value="">Semua pemilik</option>{profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.fullName}</option>)}</select>
          <button className="h-11 rounded-xl bg-forest px-4 text-sm font-semibold text-white">Terapkan</button>
        </form>
        <div className="flex rounded-xl bg-sage/60 p-1 text-sm font-semibold">
          <Link href={`/pipeline?${new URLSearchParams({ ...Object.fromEntries(query), tampilan: "papan" })}`} className={cn("rounded-lg px-3 py-2", view === "papan" && "bg-card")}>Papan</Link>
          <Link href={`/pipeline?${new URLSearchParams({ ...Object.fromEntries(query), tampilan: "tabel" })}`} className={cn("rounded-lg px-3 py-2", view === "tabel" && "bg-card")}>Tabel</Link>
        </div>
      </div>
      {deals.length === 0 && !q && !pemilik ? <EmptyState title="Pipeline belum terisi" body="Buat deal pertama dan kaitkan ke pelanggan." /> : <PipelineBoard stages={stages} deals={deals} customers={customers} profiles={profiles} canEdit={canEdit} view={view} />}
    </div>
  );
}
