export type Role = "admin" | "sales" | "support";
export type CustomerStage = "pengunjung" | "prospek" | "pembeli";
export type CustomerSource = "whatsapp" | "instagram" | "website" | "referensi" | "kunjungan" | "komunitas" | "lainnya";
export type TicketStatus = "baru" | "diproses" | "selesai";
export type TicketPriority = "rendah" | "sedang" | "tinggi";
export type Channel = "in_app" | "whatsapp" | "instagram" | "email";
export type ConversationStatus = "terbuka" | "menunggu" | "selesai";
export type SenderType = "customer" | "agent" | "system";
export type MessageKind = "agent" | "note" | "customer";
export type ActivityType = "dibuat" | "catatan" | "perubahan_tahap" | "deal" | "tiket" | "pesan" | "tindak_lanjut";

export type Organization = { id: string; name: string; inviteCode: string; createdAt: string };
export type Profile = { id: string; organizationId: string; fullName: string; email: string; role: Role; createdAt: string };
export type SessionUser = Profile & { organizationName: string };
export type Tag = { id: string; organizationId: string; name: string; color: string };

export type Customer = {
  id: string;
  organizationId: string;
  name: string;
  phone: string | null;
  email: string | null;
  whatsappNumber: string | null;
  ownerId: string | null;
  ownerName: string | null;
  source: CustomerSource;
  stage: CustomerStage;
  city: string | null;
  notes: string | null;
  tags: Tag[];
  createdAt: string;
  updatedAt: string;
};

export type CustomerInput = {
  name: string;
  phone: string | null;
  email: string | null;
  whatsappNumber: string | null;
  ownerId: string | null;
  source: CustomerSource;
  stage: CustomerStage;
  city: string | null;
  notes: string | null;
  tagIds: string[];
  newTagName: string | null;
};

export type Activity = {
  id: string;
  customerId: string;
  actorId: string | null;
  actorName: string | null;
  type: ActivityType;
  title: string;
  body: string | null;
  createdAt: string;
};

export type ConversationListItem = {
  id: string;
  customerId: string;
  customerName: string;
  customerStage: CustomerStage;
  channel: Channel;
  status: ConversationStatus;
  assigneeId: string | null;
  assigneeName: string | null;
  subject: string | null;
  lastMessagePreview: string | null;
  lastMessageAt: string;
  lastSenderType: SenderType;
};

export type MessageItem = {
  id: string;
  senderType: SenderType;
  senderId: string | null;
  senderName: string | null;
  body: string;
  isInternalNote: boolean;
  channel: Channel;
  createdAt: string;
};

export type ConversationDetail = ConversationListItem & { messages: MessageItem[] };

export type PipelineStage = {
  id: string;
  organizationId: string;
  name: string;
  position: number;
  color: string;
  isWon: boolean;
  isLost: boolean;
};

export type Deal = {
  id: string;
  customerId: string;
  customerName: string;
  title: string;
  valueIdr: number;
  stageId: string;
  stageName: string;
  stageColor: string;
  isWon: boolean;
  isLost: boolean;
  ownerId: string | null;
  ownerName: string | null;
  expectedCloseDate: string | null;
  notes: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DealInput = {
  title: string;
  customerId: string;
  valueIdr: number;
  stageId: string;
  ownerId: string | null;
  expectedCloseDate: string | null;
  notes: string | null;
};

export type Ticket = {
  id: string;
  customerId: string;
  customerName: string;
  title: string;
  description: string | null;
  status: TicketStatus;
  priority: TicketPriority;
  assigneeId: string | null;
  assigneeName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TicketInput = {
  title: string;
  customerId: string;
  description: string | null;
  status: TicketStatus;
  priority: TicketPriority;
  assigneeId: string | null;
};

export type FollowUpItem = {
  id: string;
  customerId: string;
  customerName: string | null;
  dealId: string | null;
  dealTitle: string | null;
  assigneeId: string | null;
  assigneeName: string | null;
  title: string;
  notes: string | null;
  dueAt: string;
  completedAt: string | null;
  overdue: boolean;
  createdAt: string;
};

export type FollowUpInput = {
  title: string;
  customerId: string;
  dealId: string | null;
  assigneeId: string | null;
  notes: string | null;
  dueAt: string;
};

export type CustomerFilters = { q?: string; stage?: CustomerStage | ""; ownerId?: string; tagId?: string };
export type ConversationFilters = { q?: string; status?: ConversationStatus | ""; assigneeId?: string; customerId?: string };
export type DealFilters = { q?: string; ownerId?: string; customerId?: string };
export type TicketFilters = { q?: string; status?: TicketStatus | ""; priority?: TicketPriority | ""; assigneeId?: string; customerId?: string };
export type FollowUpFilters = { scope?: "jatuh_tempo" | "terbuka" | "selesai" | "semua"; assigneeId?: string; customerId?: string };

export type DashboardData = {
  stats: {
    customers: number;
    leads: number;
    buyers: number;
    visitors: number;
    openDeals: number;
    pipelineValue: number;
    wonThisMonth: number;
    dueFollowUps: number;
    goalTarget: number;
  };
  due: FollowUpItem[];
  conversations: ConversationListItem[];
  stages: { id: string; name: string; color: string; count: number; value: number; isWon: boolean; isLost: boolean }[];
};

export type NavCounts = { openConversations: number; dueFollowUps: number };
