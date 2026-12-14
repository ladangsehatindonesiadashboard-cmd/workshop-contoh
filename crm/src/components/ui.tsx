import type { ButtonHTMLAttributes, ReactNode } from "react";
import { textOn } from "@/lib/format";

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

const variants = {
  primary: "bg-turmeric text-white hover:bg-[#a34b1b]",
  secondary: "border border-line bg-card text-foreground hover:bg-sage",
  ghost: "text-foreground hover:bg-forest/5",
  danger: "bg-danger text-white hover:bg-[#7f2424]",
};
const sizes = { sm: "h-9 px-3 text-sm", md: "h-11 px-4 text-sm" };

export function buttonClass(variant: keyof typeof variants = "primary", size: keyof typeof sizes = "md", className?: string) {
  return cn("inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-60", variants[variant], sizes[size], className);
}

export function Button({ variant = "primary", size = "md", className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants; size?: keyof typeof sizes }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

export const inputClass = "w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted/70";

export function Field({ label, children, hint, className }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export function Badge({ children, color, tone = "sage" }: { children: ReactNode; color?: string; tone?: "sage" | "danger" | "warning" | "info" | "muted" }) {
  if (color) return <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold" style={{ background: color, color: textOn(color) }}>{children}</span>;
  const tones = { sage: "bg-sage text-forest", danger: "bg-red-100 text-danger", warning: "bg-amber-100 text-warning", info: "bg-sky-100 text-info", muted: "bg-line text-foreground" };
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold", tones[tone])}>{children}</span>;
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-card px-6 py-14 text-center">
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Initials({ name, className }: { name: string; className?: string }) {
  const parts = name.trim().split(/\s+/);
  const letters = `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  return <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sage text-sm font-semibold text-forest", className)}>{letters}</span>;
}

export function LeafMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#1B3A2F" />
      <path d="M16 6.2c1.9 4 6.4 6.3 6.4 11.4a6.4 6.4 0 1 1-12.8 0c0-5.1 4.5-7.4 6.4-11.4z" fill="#F4F1EA" />
      <path d="M16 14.5c.35 2.2 1.3 3.6 2.8 4.6" stroke="#D86B2A" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf">{eyebrow}</p> : null}
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("rounded-3xl border border-line bg-card p-4 sm:p-5", className)}>{children}</section>;
}
