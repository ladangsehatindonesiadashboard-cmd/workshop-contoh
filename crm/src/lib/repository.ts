import type {
  Activity,
  Channel,
  ConversationDetail,
  ConversationFilters,
  ConversationListItem,
  ConversationStatus,
  Customer,
  CustomerFilters,
  CustomerInput,
  CustomerStage,
  DashboardData,
  Deal,
  DealFilters,
  DealInput,
  FollowUpFilters,
  FollowUpInput,
  FollowUpItem,
  MessageKind,
  NavCounts,
  Organization,
  PipelineStage,
  Profile,
  Role,
  SessionUser,
  Tag,
  Ticket,
  TicketFilters,
  TicketInput,
} from "@/lib/types";

export interface CrmRepository {
  counts(orgId: string): Promise<NavCounts>;
  listProfiles(orgId: string): Promise<Profile[]>;
  updateProfileRole(actor: SessionUser, profileId: string, role: Role): Promise<void>;
  getOrganization(orgId: string): Promise<Organization>;
  updateOrganization(actor: SessionUser, name: string): Promise<void>;
  regenerateInvite(actor: SessionUser): Promise<string>;
  listTags(orgId: string): Promise<Tag[]>;
  listCustomers(orgId: string, filters: CustomerFilters): Promise<Customer[]>;
  getCustomer(orgId: string, id: string): Promise<Customer | null>;
  createCustomer(actor: SessionUser, input: CustomerInput): Promise<Customer>;
  updateCustomer(actor: SessionUser, id: string, input: CustomerInput): Promise<Customer>;
  updateCustomerStage(actor: SessionUser, id: string, stage: CustomerStage): Promise<void>;
  deleteCustomer(actor: SessionUser, id: string): Promise<void>;
  listActivities(orgId: string, customerId: string): Promise<Activity[]>;
  addNote(actor: SessionUser, customerId: string, body: string): Promise<void>;
  listConversations(orgId: string, filters: ConversationFilters): Promise<ConversationListItem[]>;
  getConversation(orgId: string, id: string): Promise<ConversationDetail | null>;
  sendMessage(actor: SessionUser, conversationId: string, body: string, kind: MessageKind): Promise<void>;
  createConversation(actor: SessionUser, input: { customerId: string; channel: Channel; subject?: string | null }): Promise<string>;
  updateConversation(actor: SessionUser, id: string, patch: { status?: ConversationStatus; assigneeId?: string | null }): Promise<void>;
  listStages(orgId: string): Promise<PipelineStage[]>;
  createStage(actor: SessionUser, input: { name: string; color: string }): Promise<void>;
  updateStage(actor: SessionUser, id: string, input: { name: string; color: string; isWon: boolean; isLost: boolean }): Promise<void>;
  moveStage(actor: SessionUser, id: string, direction: -1 | 1): Promise<void>;
  deleteStage(actor: SessionUser, id: string): Promise<void>;
  listDeals(orgId: string, filters: DealFilters): Promise<Deal[]>;
  createDeal(actor: SessionUser, input: DealInput): Promise<string>;
  updateDeal(actor: SessionUser, id: string, input: DealInput): Promise<void>;
  moveDeal(actor: SessionUser, id: string, stageId: string): Promise<void>;
  deleteDeal(actor: SessionUser, id: string): Promise<void>;
  listTickets(orgId: string, filters: TicketFilters): Promise<Ticket[]>;
  getTicket(orgId: string, id: string): Promise<Ticket | null>;
  createTicket(actor: SessionUser, input: TicketInput): Promise<string>;
  updateTicket(actor: SessionUser, id: string, input: TicketInput): Promise<void>;
  deleteTicket(actor: SessionUser, id: string): Promise<void>;
  listFollowUps(orgId: string, filters: FollowUpFilters): Promise<FollowUpItem[]>;
  createFollowUp(actor: SessionUser, input: FollowUpInput): Promise<void>;
  completeFollowUp(actor: SessionUser, id: string, done: boolean): Promise<void>;
  dashboard(orgId: string): Promise<DashboardData>;
  setGoal(actor: SessionUser, targetIdr: number): Promise<void>;
}
