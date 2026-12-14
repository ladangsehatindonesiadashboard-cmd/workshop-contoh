"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="rounded-3xl border border-line bg-card p-8">
      <h2 className="text-xl font-semibold">Terjadi kesalahan</h2>
      <p className="mt-2 text-sm text-muted">{error.message || "Data tidak dapat dimuat. Coba lagi."}</p>
      <button className="mt-5 rounded-xl bg-forest px-4 py-2 text-sm font-semibold text-white" onClick={reset}>Coba lagi</button>
    </div>
  );
}
