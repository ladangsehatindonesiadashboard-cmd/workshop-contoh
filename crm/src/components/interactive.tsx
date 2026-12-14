"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { login, signup } from "@/lib/actions/auth";
import { addNoteAction, moveDealAction, sendMessageAction, updateOrganizationAction } from "@/lib/actions/mutations";
import type { ActionState } from "@/lib/actions/shared";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/demo/seed";
import { roleLabels } from "@/lib/labels";
import { buttonClass, cn, inputClass } from "@/components/ui";

export function LoginForm({ demo }: { demo: boolean }) {
  const [state, action, pending] = useActionState(login, null);
  const form = useRef<HTMLFormElement>(null);
  function enterAs(email: string) {
    const node = form.current;
    if (!node) return;
    const emailInput = node.elements.namedItem("email");
    const passwordInput = node.elements.namedItem("password");
    if (emailInput instanceof HTMLInputElement) emailInput.value = email;
    if (passwordInput instanceof HTMLInputElement) passwordInput.value = DEMO_PASSWORD;
    node.requestSubmit();
  }
  return (
    <div className="space-y-6">
      <form ref={form} action={action} className="space-y-4">
        <label className="block"><span className="mb-1.5 block text-sm font-medium">Email</span><input name="email" type="email" autoComplete="email" required className={inputClass} /></label>
        <label className="block"><span className="mb-1.5 block text-sm font-medium">Kata sandi</span><input name="password" type="password" autoComplete="current-password" required className={inputClass} /></label>
        {state?.error ? <p className="text-sm text-danger">{state.error}</p> : null}
        <button className={buttonClass("primary", "md", "w-full")} disabled={pending}>{pending ? "Memeriksa..." : "Masuk"}</button>
      </form>
      {demo ? (
        <div className="rounded-2xl border border-line bg-sage/40 p-4">
          <p className="text-sm font-semibold">Akun demo</p>
          <p className="mt-1 text-xs leading-5 text-muted">Kata sandi semua akun: {DEMO_PASSWORD}. Data tetap di mesin ini.</p>
          <div className="mt-3 grid gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button key={account.email} type="button" className={buttonClass("secondary", "sm", "w-full justify-between")} onClick={() => enterAs(account.email)}>
                <span>{account.name}</span><span className="text-muted">{roleLabels[account.role]}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, null);
  const [mode, setMode] = useState<"buat" | "gabung">("buat");
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="mode" value={mode} />
      <div className="grid grid-cols-2 rounded-xl bg-sage/50 p-1 text-sm font-semibold">
        <button type="button" className={cn("rounded-lg px-3 py-2", mode === "buat" && "bg-card")} onClick={() => setMode("buat")}>Buat organisasi</button>
        <button type="button" className={cn("rounded-lg px-3 py-2", mode === "gabung" && "bg-card")} onClick={() => setMode("gabung")}>Gabung tim</button>
      </div>
      <label className="block"><span className="mb-1.5 block text-sm font-medium">Nama</span><input name="fullName" required className={inputClass} /></label>
      <label className="block"><span className="mb-1.5 block text-sm font-medium">Email</span><input name="email" type="email" required className={inputClass} /></label>
      <label className="block"><span className="mb-1.5 block text-sm font-medium">Kata sandi</span><input name="password" type="password" minLength={8} required className={inputClass} /></label>
      {mode === "buat" ? (
        <label className="block"><span className="mb-1.5 block text-sm font-medium">Nama organisasi</span><input name="organizationName" required className={inputClass} placeholder="Ladang Sehat Indonesia" /></label>
      ) : (
        <>
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Kode undangan</span><input name="inviteCode" required className={inputClass} /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Peran</span>
            <select name="role" className={inputClass} defaultValue="sales"><option value="sales">Penjualan</option><option value="support">Dukungan</option></select>
          </label>
        </>
      )}
      {state?.error ? <p className="text-sm text-danger">{state.error}</p> : null}
      <button className={buttonClass("primary", "md", "w-full")} disabled={pending}>{pending ? "Menyimpan..." : mode === "buat" ? "Buat ruang kerja" : "Gabung"}</button>
    </form>
  );
}

export function FormDialog({ label, title, action, children, variant = "primary", submitLabel = "Simpan" }: { label: string; title: string; action: (state: ActionState, formData: FormData) => Promise<ActionState>; children: ReactNode; variant?: "primary" | "secondary"; submitLabel?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(action, null);
  useEffect(() => { if (state?.ok) { dialog.current?.close(); form.current?.reset(); } }, [state]);
  return (
    <>
      <button type="button" className={buttonClass(variant, "sm")} onClick={() => dialog.current?.showModal()}>{label}</button>
      <dialog ref={dialog} className="w-[min(100%,40rem)] rounded-3xl border border-line bg-card p-0 shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <form method="dialog"><button className="text-sm text-muted">Tutup</button></form>
        </div>
        <form ref={form} action={formAction} className="space-y-4 px-5 py-4">
          {children}
          {state?.error ? <p className="text-sm text-danger">{state.error}</p> : null}
          <div className="flex justify-end gap-2">
            <button type="button" className={buttonClass("ghost", "sm")} onClick={() => dialog.current?.close()}>Batal</button>
            <button className={buttonClass("primary", "sm")} disabled={pending}>{pending ? "Menyimpan..." : submitLabel}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export function ActionForm({ action, children, className }: { action: (state: ActionState, formData: FormData) => Promise<ActionState>; children: ReactNode; className?: string }) {
  const [state, formAction] = useActionState(action, null);
  return <form action={formAction} className={className}>{children}{state?.error ? <p className="text-sm text-danger">{state.error}</p> : null}</form>;
}

export function InstantForm({ action, children, className }: { action: (state: ActionState, formData: FormData) => Promise<ActionState>; children: ReactNode; className?: string }) {
  const [state, formAction] = useActionState(action, null);
  return <form action={formAction} className={className} onChange={(event) => event.currentTarget.requestSubmit()}>{children}{state?.error ? <p className="mt-1 text-xs text-danger">{state.error}</p> : null}</form>;
}

export function NoteForm({ customerId }: { customerId: string }) {
  const [state, formAction, pending] = useActionState(addNoteAction, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={formAction} className="space-y-2">
      <input type="hidden" name="customerId" value={customerId} />
      <textarea name="body" required rows={3} className={inputClass} placeholder="Catatan hanya untuk tim" />
      {state?.error ? <p className="text-sm text-danger">{state.error}</p> : null}
      <button className={buttonClass("secondary", "sm")} disabled={pending}>{pending ? "Menyimpan..." : "Tambah catatan"}</button>
    </form>
  );
}

export function Composer({ conversationId }: { conversationId: string }) {
  const [state, action, pending] = useActionState(sendMessageAction, null);
  const [kind, setKind] = useState("agent");
  return (
    <form key={state?.ok ? "terkirim" : "draf"} action={action} className={cn("border-t border-line p-3", kind === "note" && "bg-amber-50")}>
      <input type="hidden" name="conversationId" value={conversationId} />
      <textarea name="body" required rows={3} className={inputClass} placeholder={kind === "note" ? "Catatan internal, hanya untuk tim" : "Tulis pesan"} />
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2 text-xs font-medium">
          {[["agent", "Balasan tim"], ["note", "Catatan internal"], ["customer", "Catat pesan pelanggan"]].map(([value, label]) => (
            <label key={value} className={cn("rounded-full border px-3 py-1.5", kind === value ? "border-forest bg-forest text-sage" : "border-line bg-white")}>
              <input className="sr-only" type="radio" name="kind" value={value} checked={kind === value} onChange={() => setKind(value)} />
              {label}
            </label>
          ))}
        </div>
        <button className={buttonClass("primary", "sm")} disabled={pending}>{pending ? "Mengirim..." : "Kirim"}</button>
      </div>
      {state?.error ? <p className="mt-2 text-sm text-danger">{state.error}</p> : null}
    </form>
  );
}

export function ConfirmSubmit({ action, label, message, id }: { action: (formData: FormData) => void | Promise<void>; label: string; message: string; id: string }) {
  return (
    <form action={action} onSubmit={(event) => { if (!window.confirm(message)) event.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      <button className={buttonClass("danger", "sm")}>{label}</button>
    </form>
  );
}

export function OrgNameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState(updateOrganizationAction, null);
  return (
    <form action={action} className="mt-3 flex flex-col gap-2 sm:flex-row">
      <input name="name" required defaultValue={name} className={inputClass} />
      <button className={buttonClass()} disabled={pending}>{pending ? "Menyimpan..." : "Simpan nama"}</button>
      {state?.error ? <p className="text-sm text-danger">{state.error}</p> : null}
    </form>
  );
}

export function CopyButton({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" className="text-sm font-semibold text-forest" onClick={async () => { await navigator.clipboard.writeText(value); setDone(true); window.setTimeout(() => setDone(false), 1600); }}>{done ? "Tersalin" : "Salin"}</button>;
}

export { moveDealAction };
