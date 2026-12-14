"use client";

import { useState } from "react";
import { deleteDealAction, moveDealAction, updateDealAction } from "@/lib/actions/mutations";
import { formatIDR, formatIDRCompact } from "@/lib/format";
import type { Deal, PipelineStage, Profile } from "@/lib/types";
import { DealFields } from "@/components/fields";
import { ConfirmSubmit, FormDialog } from "@/components/interactive";
import { Badge } from "@/components/ui";

export function PipelineBoard({ stages, deals, customers, profiles, canEdit, view }: { stages: PipelineStage[]; deals: Deal[]; customers: { id: string; name: string }[]; profiles: Profile[]; canEdit: boolean; view: "papan" | "tabel" }) {
  const [error, setError] = useState<string | null>(null);
  if (view === "tabel") {
    return (
      <div className="overflow-x-auto rounded-3xl border border-line bg-card">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
            <tr>
              {["Deal", "Pelanggan", "Tahap", "Nilai", "Pemilik", "Perkiraan"].map((label) => <th key={label} className="px-4 py-3 font-medium">{label}</th>)}
              {canEdit ? <th className="px-4 py-3 font-medium">Aksi</th> : null}
            </tr>
          </thead>
          <tbody>
            {deals.map((deal) => (
              <tr key={deal.id} className="border-b border-line/80 last:border-0">
                <td className="px-4 py-3 font-medium">{deal.title}</td>
                <td className="px-4 py-3">{deal.customerName}</td>
                <td className="px-4 py-3"><Badge color={deal.stageColor}>{deal.stageName}</Badge></td>
                <td className="px-4 py-3">{formatIDR(deal.valueIdr)}</td>
                <td className="px-4 py-3">{deal.ownerName ?? "—"}</td>
                <td className="px-4 py-3">{deal.expectedCloseDate ?? "—"}</td>
                {canEdit ? <td className="px-4 py-3"><EditDeal deal={deal} customers={customers} stages={stages} profiles={profiles} /></td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <div>
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}
      <div className="flex gap-3 overflow-x-auto pb-3">
        {stages.map((stage) => {
          const cards = deals.filter((deal) => deal.stageId === stage.id);
          return (
            <section key={stage.id} className="w-[280px] shrink-0 rounded-3xl border border-line bg-background/70 p-3">
              <Badge color={stage.color}>{stage.name}</Badge>
              <p className="mb-3 mt-2 text-xs text-muted">{cards.length} deal · {formatIDRCompact(cards.reduce((sum, deal) => sum + deal.valueIdr, 0))}</p>
              <div className="space-y-2">
                {cards.map((deal) => (
                  <article key={deal.id} className="rounded-2xl border border-line bg-card p-3">
                    <p className="font-semibold leading-5">{deal.title}</p>
                    <p className="mt-1 text-sm text-muted">{deal.customerName}</p>
                    <p className="mt-3 text-sm font-semibold text-forest">{formatIDR(deal.valueIdr)}</p>
                    <p className="mt-1 text-xs text-muted">{deal.ownerName ?? "Tanpa pemilik"}{deal.expectedCloseDate ? ` · ${deal.expectedCloseDate}` : ""}</p>
                    {canEdit ? (
                      <div className="mt-3 space-y-2">
                        <select className="w-full rounded-lg border border-line bg-white px-2 py-1.5 text-sm" value={deal.stageId} onChange={async (event) => setError((await moveDealAction(deal.id, event.target.value))?.error ?? null)}>
                          {stages.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                        </select>
                        <EditDeal deal={deal} customers={customers} stages={stages} profiles={profiles} />
                      </div>
                    ) : null}
                  </article>
                ))}
                {cards.length === 0 ? <p className="rounded-2xl border border-dashed border-line px-3 py-6 text-center text-xs text-muted">Kosong</p> : null}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function EditDeal({ deal, customers, stages, profiles }: { deal: Deal; customers: { id: string; name: string }[]; stages: PipelineStage[]; profiles: Profile[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      <FormDialog label="Ubah" title={deal.title} action={updateDealAction} variant="secondary" submitLabel="Simpan">
        <DealFields deal={deal} customers={customers} stages={stages} profiles={profiles} />
      </FormDialog>
      <ConfirmSubmit action={deleteDealAction} id={deal.id} label="Hapus" message="Hapus deal ini?" />
    </div>
  );
}

