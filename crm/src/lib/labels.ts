import type { ActivityType, Channel, ConversationStatus, CustomerSource, CustomerStage, Role, TicketPriority, TicketStatus } from "@/lib/types";

export const roleLabels: Record<Role, string> = { admin: "Admin", sales: "Penjualan", support: "Dukungan" };
export const stageLabels: Record<CustomerStage, string> = { pengunjung: "Pengunjung", prospek: "Prospek", pembeli: "Pembeli" };
export const sourceLabels: Record<CustomerSource, string> = {
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  website: "Situs web",
  referensi: "Referensi",
  kunjungan: "Kunjungan",
  komunitas: "Komunitas",
  lainnya: "Lainnya",
};
export const channelLabels: Record<Channel, string> = { in_app: "Aplikasi", whatsapp: "WhatsApp", instagram: "Instagram", email: "Email" };
export const conversationStatusLabels: Record<ConversationStatus, string> = { terbuka: "Terbuka", menunggu: "Menunggu", selesai: "Selesai" };
export const ticketStatusLabels: Record<TicketStatus, string> = { baru: "Baru", diproses: "Diproses", selesai: "Selesai" };
export const priorityLabels: Record<TicketPriority, string> = { rendah: "Rendah", sedang: "Sedang", tinggi: "Tinggi" };
export const activityLabels: Record<ActivityType, string> = {
  dibuat: "Pelanggan",
  catatan: "Catatan",
  perubahan_tahap: "Tahap",
  deal: "Deal",
  tiket: "Tiket",
  pesan: "Pesan",
  tindak_lanjut: "Tindak lanjut",
};

export const customerStages = Object.keys(stageLabels) as CustomerStage[];
export const customerSources = Object.keys(sourceLabels) as CustomerSource[];
export const channels = Object.keys(channelLabels) as Channel[];
export const conversationStatuses = Object.keys(conversationStatusLabels) as ConversationStatus[];
export const ticketStatuses = Object.keys(ticketStatusLabels) as TicketStatus[];
export const ticketPriorities = Object.keys(priorityLabels) as TicketPriority[];
export const roles = Object.keys(roleLabels) as Role[];
export const TAG_COLORS = ["#1B3A2F", "#2F6F4E", "#C45C22", "#1D4E89", "#8A5A12", "#9F2D2D", "#3D7A8C"];
export const STAGE_COLORS = ["#8AA392", "#3D7A8C", "#C45C22", "#C4A35A", "#2F6F4E", "#8C6A6A", "#1D4E89", "#1B3A2F"];
