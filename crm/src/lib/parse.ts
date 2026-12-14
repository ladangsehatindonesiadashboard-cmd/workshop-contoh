import { channels, conversationStatuses, customerSources, customerStages, roles, ticketPriorities, ticketStatuses } from "@/lib/labels";
import type { Channel, ConversationStatus, CustomerInput, CustomerStage, DealInput, FollowUpInput, MessageKind, Role, TicketInput } from "@/lib/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function requireId(value: string, label: string) {
  if (!UUID.test(value)) throw new Error(`${label} tidak valid.`);
  return value;
}

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "");
}
function line(value: string, max: number) {
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}
function multi(value: string, max: number) {
  return value.replace(/\r\n/g, "\n").trim().slice(0, max);
}
function optional(value: string, max: number) {
  const cleaned = line(value, max);
  return cleaned ? cleaned : null;
}
function oneOf<T extends string>(value: string, allowed: readonly T[], label: string): T {
  if ((allowed as readonly string[]).includes(value)) return value as T;
  throw new Error(`${label} tidak valid.`);
}
function optionalId(value: string) {
  const trimmed = value.trim();
  return trimmed ? requireId(trimmed, "Pilihan") : null;
}

export function parseCustomer(formData: FormData): CustomerInput {
  const name = line(text(formData, "name"), 120);
  if (name.length < 2) throw new Error("Nama pelanggan minimal 2 karakter.");
  const email = optional(text(formData, "email"), 160);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Format email tidak valid.");
  return {
    name,
    phone: optional(text(formData, "phone"), 40),
    email,
    whatsappNumber: optional(text(formData, "whatsappNumber"), 40),
    ownerId: optionalId(text(formData, "ownerId")),
    source: oneOf(text(formData, "source") || "lainnya", customerSources, "Sumber"),
    stage: oneOf(text(formData, "stage") || "pengunjung", customerStages, "Tahap pelanggan"),
    city: optional(text(formData, "city"), 80),
    notes: multi(text(formData, "notes"), 5000) || null,
    tagIds: formData.getAll("tagIds").map(String).filter((value) => UUID.test(value)),
    newTagName: optional(text(formData, "newTagName"), 40),
  };
}

export function parseDeal(formData: FormData): DealInput {
  const title = line(text(formData, "title"), 160);
  if (title.length < 2) throw new Error("Judul deal minimal 2 karakter.");
  const digits = text(formData, "valueIdr").replace(/[^\d]/g, "");
  const valueIdr = digits ? Number(digits) : 0;
  if (!Number.isSafeInteger(valueIdr) || valueIdr < 0) throw new Error("Nilai deal tidak valid.");
  const expected = text(formData, "expectedCloseDate").trim();
  if (expected && !/^\d{4}-\d{2}-\d{2}$/.test(expected)) throw new Error("Tanggal perkiraan tidak valid.");
  return {
    title,
    customerId: requireId(text(formData, "customerId"), "Pelanggan"),
    valueIdr,
    stageId: requireId(text(formData, "stageId"), "Tahap"),
    ownerId: optionalId(text(formData, "ownerId")),
    expectedCloseDate: expected || null,
    notes: multi(text(formData, "notes"), 5000) || null,
  };
}

export function parseTicket(formData: FormData): TicketInput {
  const title = line(text(formData, "title"), 160);
  if (title.length < 2) throw new Error("Judul tiket minimal 2 karakter.");
  return {
    title,
    customerId: requireId(text(formData, "customerId"), "Pelanggan"),
    description: multi(text(formData, "description"), 5000) || null,
    status: oneOf(text(formData, "status") || "baru", ticketStatuses, "Status tiket"),
    priority: oneOf(text(formData, "priority") || "sedang", ticketPriorities, "Prioritas"),
    assigneeId: optionalId(text(formData, "assigneeId")),
  };
}

export function parseFollowUp(formData: FormData): FollowUpInput {
  const title = line(text(formData, "title"), 160);
  if (title.length < 2) throw new Error("Judul tindak lanjut minimal 2 karakter.");
  const due = text(formData, "dueAt").trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(due)) throw new Error("Waktu tindak lanjut wajib diisi.");
  const dueAt = new Date(`${due}:00+07:00`);
  if (Number.isNaN(dueAt.getTime())) throw new Error("Waktu tindak lanjut tidak valid.");
  return {
    title,
    customerId: requireId(text(formData, "customerId"), "Pelanggan"),
    dealId: optionalId(text(formData, "dealId")),
    assigneeId: optionalId(text(formData, "assigneeId")),
    notes: multi(text(formData, "notes"), 2000) || null,
    dueAt: dueAt.toISOString(),
  };
}

export function parseMessage(formData: FormData) {
  const body = multi(text(formData, "body"), 4000);
  if (!body) throw new Error("Pesan tidak boleh kosong.");
  const kind = text(formData, "kind");
  if (kind !== "agent" && kind !== "note" && kind !== "customer") throw new Error("Jenis pesan tidak valid.");
  return { conversationId: requireId(text(formData, "conversationId"), "Percakapan"), body, kind: kind as MessageKind };
}

export function parseRole(value: string): Role {
  return oneOf(value, roles, "Peran");
}
export function parseChannel(value: string): Channel {
  return oneOf(value, channels, "Kanal");
}
export function parseConversationStatus(value: string): ConversationStatus {
  return oneOf(value, conversationStatuses, "Status percakapan");
}
export function parseCustomerStage(value: string): CustomerStage {
  return oneOf(value, customerStages, "Tahap pelanggan");
}
