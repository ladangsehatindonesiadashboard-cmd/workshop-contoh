import { resetDemo } from "@/lib/actions/auth";
import { createStageAction, deleteStageAction, moveStageAction, regenerateInviteAction, setGoalAction, updateRoleAction, updateStageAction } from "@/lib/actions/mutations";
import { requireSession } from "@/lib/auth";
import { crm } from "@/lib/crm";
import { jakartaMonthKey } from "@/lib/format";
import { roleLabels, roles, STAGE_COLORS } from "@/lib/labels";
import { isDemoMode } from "@/lib/mode";
import { canManageSettings } from "@/lib/permissions";
import { ActionForm, CopyButton, OrgNameForm } from "@/components/interactive";
import { PageHeader, Panel, inputClass } from "@/components/ui";

export default async function Page() {
  const session = await requireSession();
  const repo = await crm();
  const [org, profiles, stages, dashboard] = await Promise.all([
    repo.getOrganization(session.organizationId),
    repo.listProfiles(session.organizationId),
    repo.listStages(session.organizationId),
    repo.dashboard(session.organizationId),
  ]);
  const admin = canManageSettings(session.role);
  return (
    <div className="space-y-4">
      <PageHeader title="Pengaturan" description={`${session.fullName} masuk sebagai ${roleLabels[session.role]}. Perubahan organisasi hanya untuk admin.`} />
      <Panel>
        <h2 className="text-lg font-semibold">Organisasi</h2>
        {admin ? <OrgNameForm name={org.name} /> : <p className="mt-2 text-sm">{org.name}</p>}
        {admin ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <p className="text-sm">Kode undangan: <span className="font-semibold tracking-wide">{org.inviteCode}</span></p>
            <CopyButton value={org.inviteCode} />
            <form action={regenerateInviteAction}><button className="text-sm font-semibold text-forest">Buat kode baru</button></form>
          </div>
        ) : <p className="mt-2 text-sm text-muted">Minta kode undangan kepada admin.</p>}
      </Panel>
      <Panel>
        <h2 className="text-lg font-semibold">Tim</h2>
        <ul className="mt-3 divide-y divide-line">
          {profiles.map((profile) => (
            <li key={profile.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div><p className="font-medium">{profile.fullName}</p><p className="text-sm text-muted">{profile.email}</p></div>
              {admin ? (
                <ActionForm action={updateRoleAction} className="flex flex-wrap gap-2">
                  <input type="hidden" name="profileId" value={profile.id} />
                  <select name="role" defaultValue={profile.role} className={inputClass}>{roles.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}</select>
                  <button className="h-11 rounded-xl bg-forest px-3 text-sm font-semibold text-white">Simpan</button>
                </ActionForm>
              ) : <p className="text-sm">{roleLabels[profile.role]}</p>}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel>
        <h2 className="text-lg font-semibold">Tahap pipeline</h2>
        <div className="mt-4 space-y-3">
          {stages.map((stage, index) => (
            <div key={stage.id} className="rounded-2xl border border-line p-3">
              {admin ? (
                <ActionForm action={updateStageAction} className="grid gap-2 lg:grid-cols-[1fr_140px_auto_auto_auto]">
                  <input type="hidden" name="id" value={stage.id} />
                  <input name="name" defaultValue={stage.name} className={inputClass} />
                  <select name="color" defaultValue={stage.color} className={inputClass}>{STAGE_COLORS.map((color) => <option key={color} value={color}>{color}</option>)}</select>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isWon" defaultChecked={stage.isWon} /> Menang</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isLost" defaultChecked={stage.isLost} /> Kalah</label>
                  <button className="h-11 rounded-xl bg-forest px-3 text-sm font-semibold text-white">Simpan</button>
                </ActionForm>
              ) : <p className="font-medium">{stage.name}</p>}
              {admin ? (
                <div className="mt-2 flex gap-3 text-xs">
                  <form action={moveStageAction}><input type="hidden" name="id" value={stage.id} /><input type="hidden" name="direction" value="-1" /><button disabled={index === 0} className="font-semibold text-forest disabled:opacity-40">Naik</button></form>
                  <form action={moveStageAction}><input type="hidden" name="id" value={stage.id} /><input type="hidden" name="direction" value="1" /><button disabled={index === stages.length - 1} className="font-semibold text-forest disabled:opacity-40">Turun</button></form>
                  <form action={deleteStageAction}><input type="hidden" name="id" value={stage.id} /><button className="font-semibold text-danger">Hapus</button></form>
                </div>
              ) : null}
            </div>
          ))}
        </div>
        {admin ? (
          <ActionForm action={createStageAction} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input name="name" required placeholder="Nama tahap baru" className={inputClass} />
            <select name="color" className={inputClass}>{STAGE_COLORS.map((color) => <option key={color} value={color}>{color}</option>)}</select>
            <button className="h-11 rounded-xl bg-turmeric px-4 text-sm font-semibold text-white">Tambah</button>
          </ActionForm>
        ) : null}
      </Panel>
      <Panel>
        <h2 className="text-lg font-semibold">Target {jakartaMonthKey().slice(0, 7)}</h2>
        <p className="mt-1 text-sm text-muted">Menang bulan ini {dashboard.stats.wonThisMonth.toLocaleString("id-ID")} rupiah.</p>
        {admin ? (
          <ActionForm action={setGoalAction} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input name="target" inputMode="numeric" defaultValue={dashboard.stats.goalTarget || ""} className={inputClass} placeholder="25000000" />
            <button className="h-11 rounded-xl bg-forest px-4 text-sm font-semibold text-white">Simpan target</button>
          </ActionForm>
        ) : <p className="mt-2 text-sm">Target diatur oleh admin.</p>}
      </Panel>
      {isDemoMode() && admin ? (
        <Panel>
          <h2 className="text-lg font-semibold">Data demo</h2>
          <p className="mt-1 text-sm text-muted">Mengembalikan pelanggan, percakapan, dan deal contoh.</p>
          <form action={resetDemo} className="mt-3"><button className="h-11 rounded-xl border border-line px-4 text-sm font-semibold">Atur ulang data demo</button></form>
        </Panel>
      ) : null}
    </div>
  );
}
