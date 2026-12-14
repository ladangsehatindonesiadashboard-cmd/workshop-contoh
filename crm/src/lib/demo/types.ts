import type { ActivityType, Channel, ConversationStatus, CustomerSource, CustomerStage, Role, SenderType, TicketPriority, TicketStatus } from "@/lib/types";

export type DemoUser = {
  id: string;
  organizationId: string;
  fullName: string;
  email: string;
  role: Role;
  password: string;
  createdAt: string;
};

export type DemoCustomer = {
  id: string;
  organizationId: string;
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
  createdAt: string;
  updatedAt: string;
};

export type DemoDB = {
  version: 1;
  organizations: { id: string; name: string; inviteCode: string; createdAt: string }[];
  users: DemoUser[];
  tags: { id: string; organizationId: string; name: string; color: string }[];
  customers: DemoCustomer[];
  activities: { id: string; organizationId: string; customerId: string; actorId: string | null; type: ActivityType; title: string; body: string | null; createdAt: string }[];
  conversations: {
    id: string;
    organizationId: string;
    customerId: string;
    channel: Channel;
    status: ConversationStatus;
    assigneeId: string | null;
    subject: string | null;
    lastMessagePreview: string | null;
    lastMessageAt: string;
    lastSenderType: SenderType;
    createdAt: string;
  }[];
  messages: {
    id: string;
    organizationId: string;
    conversationId: string;
    senderType: SenderType;
    senderId: string | null;
    body: string;
    isInternalNote: boolean;
    channel: Channel;
    createdAt: string;
  }[];
  stages: { id: string; organizationId: string; name: string; position: number; color: string; isWon: boolean; isLost: boolean }[];
  deals: {
    id: string;
    organizationId: string;
    customerId: string;
    title: string;
    valueIdr: number;
    stageId: string;
    ownerId: string | null;
    expectedCloseDate: string | null;
    notes: string | null;
    closedAt: string | null;
    createdAt: string;
    updatedAt: string;
  }[];
  tickets: {
    id: string;
    organizationId: string;
    customerId: string;
    title: string;
    description: string | null;
    status: TicketStatus;
    priority: TicketPriority;
    assigneeId: string | null;
    createdAt: string;
    updatedAt: string;
  }[];
  followUps: {
    id: string;
    organizationId: string;
    customerId: string;
    dealId: string | null;
    assigneeId: string | null;
    title: string;
    notes: string | null;
    dueAt: string;
    completedAt: string | null;
    createdAt: string;
  }[];
  goals: { id: string; organizationId: string; periodMonth: string; targetIdr: number }[];
};
