const TIME_ZONE = "Asia/Jakarta";

export function jakartaParts(now: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const pick = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value ?? "0");
  return { year: pick("year"), month: pick("month"), day: pick("day"), hour: pick("hour"), minute: pick("minute") };
}

export function jakartaMonthKey(now = new Date()) {
  const { year, month } = jakartaParts(now);
  return `${year}-${String(month).padStart(2, "0")}-01`;
}

export function endOfJakartaDay(now = new Date()) {
  const { year, month, day } = jakartaParts(now);
  return new Date(Date.UTC(year, month - 1, day, 16, 59, 59, 999));
}

export function jakartaMonthRange(now = new Date()) {
  const { year, month } = jakartaParts(now);
  const start = new Date(Date.UTC(year, month - 1, 1, -7, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, -7, 0, 0));
  return { start, end, key: jakartaMonthKey(now) };
}

export function jakartaOffset(now: Date, dayOffset: number, hour: number, minute = 0) {
  const { year, month, day } = jakartaParts(now);
  return new Date(Date.UTC(year, month - 1, day + dayOffset, hour - 7, minute, 0)).toISOString();
}

export function formatLongDate(date: Date) {
  return new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: TIME_ZONE }).format(date);
}

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE }).format(new Date(iso));
}

export function formatTime(iso: string) {
  return new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE }).format(new Date(iso));
}

export function formatRelative(iso: string, now = new Date()) {
  const min = Math.round((now.getTime() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "baru saja";
  if (min < 60) return `${min} mnt`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr} jam`;
  const day = Math.round(hr / 24);
  if (day === 1) return "kemarin";
  if (day < 7) return `${day} hari`;
  return formatDateTime(iso);
}

export function formatIDR(value: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
}

export function formatIDRCompact(value: number) {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `Rp ${trim(value / 1_000_000_000)} M`;
  if (abs >= 1_000_000) return `Rp ${trim(value / 1_000_000)} jt`;
  return formatIDR(value);
}

function trim(value: number) {
  return value.toFixed(1).replace(".", ",").replace(",0", "");
}

export function greeting(now = new Date()) {
  const { hour } = jakartaParts(now);
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

export function whatsappHref(number: string) {
  const digits = number.replace(/\D/g, "");
  const intl = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
}

export function textOn(hex: string) {
  const h = hex.replace("#", "");
  if (h.length !== 6) return "#fffcf7";
  const r = Number.parseInt(h.slice(0, 2), 16);
  const g = Number.parseInt(h.slice(2, 4), 16);
  const b = Number.parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 >= 160 ? "#1c241c" : "#fffcf7";
}

export function isOverdue(dueAt: string, completedAt: string | null, now = new Date()) {
  if (completedAt) return false;
  return new Date(dueAt).getTime() < now.getTime();
}

export function isDueByEndOfToday(dueAt: string, completedAt: string | null, now = new Date()) {
  if (completedAt) return false;
  return new Date(dueAt).getTime() <= endOfJakartaDay(now).getTime();
}

export function inJakartaMonth(iso: string | null, now = new Date()) {
  if (!iso) return false;
  const { start, end } = jakartaMonthRange(now);
  const time = new Date(iso).getTime();
  return time >= start.getTime() && time < end.getTime();
}
