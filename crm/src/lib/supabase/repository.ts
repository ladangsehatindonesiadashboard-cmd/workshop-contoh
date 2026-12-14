import type { SupabaseClient } from "@supabase/supabase-js";
import { randomInviteCode } from "@/lib/code";
import { endOfJakartaDay, isOverdue, jakartaMonthKey } from "@/lib/format";
import { TAG_COLORS, stageLabels } from "@/lib/labels";
import { buildDashboard } from "@/lib/metrics";
import { canDeleteCustomers, canDeleteTickets, canManageDeals, canManageSettings } from "@/lib/permissions";
import type { CrmRepository } from "@/lib/repository";
import type { Activity, Channel, ConversationFilters, ConversationStatus, Customer, CustomerFilters, CustomerInput, CustomerSource, CustomerStage, Deal, DealFilters, DealInput, FollowUpFilters, FollowUpInput, MessageKind, PipelineStage, Profile, Role, SenderType, SessionUser, Tag, Ticket, TicketFilters, TicketInput, TicketPriority, TicketStatus } from "@/lib/types";

type Err = { message: string; code?: string } | null;
function fail(error: Err, fallback = "Gagal menyimpan data.") {
  if (!error) return;
  console.error(error.message);
  if (error.code === "23505") throw new Error("Data tersebut sudah ada.");
  if (error.code === "23503") throw new Error("Data terkait tidak ditemukan atau masih dipakai.");
  throw new Error(fallback);
}
function money(value: number | string) {
  return typeof value === "number" ? value : Number(value);
}

export class SupabaseRepository implements CrmRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  private async profiles(orgId: string): Promise<Profile[]> {
    const { data, error } = await this.supabase.from("profiles").select("id, organization_id, full_name, email, role, created_at").eq("organization_id", orgId).order("full_name");
    fail(error, "Gagal memuat tim.");
    return ((data ?? []) as { id: string; organization_id: string; full_name: string; email: string; role: Role; created_at: string }[]).map((row) => ({
      id: row.id, organizationId: row.organization_id, fullName: row.full_name, email: row.email, role: row.role, createdAt: row.created_at,
    }));
  }

  private async touch(actor: SessionUser, customerId: string, type: Activity["type"], title: string, body: string | null) {
    fail((await this.supabase.from("activities").insert({ organization_id: actor.organizationId, customer_id: customerId, actor_id: actor.id, type, title, body })).error);
    fail((await this.supabase.from("customers").update({ updated_at: new Date().toISOString() }).eq("id", customerId).eq("organization_id", actor.organizationId)).error);
  }

  async counts(orgId: string) {
    const [open, due] = await Promise.all([
      this.supabase.from("conversations").select("id", { count: "exact", head: true }).eq("organization_id", orgId).eq("status", "terbuka"),
      this.supabase.from("follow_ups").select("id").eq("organization_id", orgId).is("completed_at", null).lte("due_at", endOfJakartaDay().toISOString()),
    ]);
    fail(open.error, "Gagal memuat kotak masuk.");
    fail(due.error, "Gagal memuat tindak lanjut.");
    return { openConversations: open.count ?? 0, dueFollowUps: (due.data ?? []).length };
  }

  async listProfiles(orgId: string) { return this.profiles(orgId); }

  async updateProfileRole(actor: SessionUser, profileId: string, role: Role) {
    if (!canManageSettings(actor.role)) throw new Error("Hanya admin yang dapat mengubah pengaturan.");
    const profiles = await this.profiles(actor.organizationId);
    const target = profiles.find((profile) => profile.id === profileId);
    if (!target) throw new Error("Anggota tim tidak ditemukan.");
    if (target.role === "admin" && role !== "admin" && profiles.filter((profile) => profile.role === "admin").length <= 1) throw new Error("Harus ada minimal satu admin.");
    fail((await this.supabase.from("profiles").update({ role }).eq("id", profileId)).error, "Gagal mengubah peran.");
  }

  async getOrganization(orgId: string) {
    const { data, error } = await this.supabase.from("organizations").select("id, name, invite_code, created_at").eq("id", orgId).single();
    fail(error, "Organisasi tidak ditemukan.");
    const row = data as { id: string; name: string; invite_code: string; created_at: string };
    return { id: row.id, name: row.name, inviteCode: row.invite_code, createdAt: row.created_at };
  }

  async updateOrganization(actor: SessionUser, name: string) {
    if (!canManageSettings(actor.role)) throw new Error("Hanya admin yang dapat mengubah pengaturan.");
    const cleaned = name.trim();
    if (cleaned.length < 2) throw new Error("Nama organisasi minimal 2 karakter.");
    fail((await this.supabase.from("organizations").update({ name: cleaned }).eq("id", actor.organizationId)).error);
  }

  async regenerateInvite(actor: SessionUser) {
    if (!canManageSettings(actor.role)) throw new Error("Hanya admin yang dapat mengubah pengaturan.");
    const code = randomInviteCode();
    fail((await this.supabase.from("organizations").update({ invite_code: code }).eq("id", actor.organizationId)).error);
    return code;
  }

  async listTags(orgId: string): Promise<Tag[]> {
    const { data, error } = await this.supabase.from("tags").select("id, organization_id, name, color").eq("organization_id", orgId).order("name");
    fail(error, "Gagal memuat label.");
    return ((data ?? []) as { id: string; organization_id: string; name: string; color: string }[]).map((row) => ({ id: row.id, organizationId: row.organization_id, name: row.name, color: row.color }));
  }

  private async hydrateCustomers(orgId: string, rows: Record<string, unknown>[]): Promise<Customer[]> {
    const [profiles, tags] = await Promise.all([this.profiles(orgId), this.tagMap(rows.map((row) => String(row.id)))]);
    return rows.map((row) => ({
      id: String(row.id),
      organizationId: String(row.organization_id),
      name: String(row.name),
      phone: (row.phone as string | null) ?? null,
      email: (row.email as string | null) ?? null,
      whatsappNumber: (row.whatsapp_number as string | null) ?? null,
      ownerId: (row.owner_id as string | null) ?? null,
      ownerName: profiles.find((profile) => profile.id === row.owner_id)?.fullName ?? null,
      source: row.source as CustomerSource,
      stage: row.stage as CustomerStage,
      city: (row.city as string | null) ?? null,
      notes: (row.notes as string | null) ?? null,
      tags: tags.get(String(row.id)) ?? [],
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    }));
  }

  private async tagMap(customerIds: string[]) {
    const map = new Map<string, Tag[]>();
    if (customerIds.length === 0) return map;
    const { data, error } = await this.supabase.from("customer_tags").select("customer_id, tags(id, organization_id, name, color)").in("customer_id", customerIds);
    fail(error, "Gagal memuat label.");
    for (const row of (data ?? []) as unknown as { customer_id: string; tags: { id: string; organization_id: string; name: string; color: string } | { id: string; organization_id: string; name: string; color: string }[] | null }[]) {
      const tag = Array.isArray(row.tags) ? row.tags[0] : row.tags;
      if (!tag) continue;
      const list = map.get(row.customer_id) ?? [];
      list.push({ id: tag.id, organizationId: tag.organization_id, name: tag.name, color: tag.color });
      map.set(row.customer_id, list);
    }
    return map;
  }

  async listCustomers(orgId: string, filters: CustomerFilters) {
    let query = this.supabase.from("customers").select("*").eq("organization_id", orgId).order("updated_at", { ascending: false }).limit(500);
    if (filters.stage) query = query.eq("stage", filters.stage);
    if (filters.ownerId) query = query.eq("owner_id", filters.ownerId);
    if (filters.q) {
      const q = filters.q.replace(/[^a-zA-Z0-9@+\s]/g, "").trim();
      if (q) query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%,email.ilike.%${q}%,whatsapp_number.ilike.%${q}%,city.ilike.%${q}%`);
    }
    if (filters.tagId) {
      const { data, error } = await this.supabase.from("customer_tags").select("customer_id").eq("tag_id", filters.tagId);
      fail(error, "Gagal memuat label.");
      const ids = ((data ?? []) as { customer_id: string }[]).map((row) => row.customer_id);
      if (ids.length === 0) return [];
      query = query.in("id", ids);
    }
    const { data, error } = await query;
    fail(error, "Gagal memuat pelanggan.");
    return this.hydrateCustomers(orgId, (data ?? []) as Record<string, unknown>[]);
  }

  async getCustomer(orgId: string, id: string) {
    const { data, error } = await this.supabase.from("customers").select("*").eq("organization_id", orgId).eq("id", id).maybeSingle();
    fail(error, "Gagal memuat pelanggan.");
    if (!data) return null;
    const [customer] = await this.hydrateCustomers(orgId, [data as Record<string, unknown>]);
    return customer ?? null;
  }

  private async resolveTags(actor: SessionUser, tagIds: string[], newTagName: string | null) {
    const tags = await this.listTags(actor.organizationId);
    const selected = tagIds.filter((id) => tags.some((tag) => tag.id === id));
    if (!newTagName) return selected;
    const existing = tags.find((tag) => tag.name.toLowerCase() === newTagName.toLowerCase());
    if (existing) {
      if (!selected.includes(existing.id)) selected.push(existing.id);
      return selected;
    }
    const { data, error } = await this.supabase.from("tags").insert({ organization_id: actor.organizationId, name: newTagName, color: TAG_COLORS[tags.length % TAG_COLORS.length] }).select("id").single();
    fail(error, "Gagal membuat label.");
    selected.push((data as { id: string }).id);
    return selected;
  }

  private async replaceTags(customerId: string, tagIds: string[]) {
    fail((await this.supabase.from("customer_tags").delete().eq("customer_id", customerId)).error);
    if (tagIds.length) fail((await this.supabase.from("customer_tags").insert(tagIds.map((tagId) => ({ customer_id: customerId, tag_id: tagId })))).error);
  }

  async createCustomer(actor: SessionUser, input: CustomerInput) {
    const tagIds = await this.resolveTags(actor, input.tagIds, input.newTagName);
    const { data, error } = await this.supabase.from("customers").insert({ organization_id: actor.organizationId, name: input.name, phone: input.phone, email: input.email, whatsapp_number: input.whatsappNumber, owner_id: input.ownerId, source: input.source, stage: input.stage, city: input.city, notes: input.notes }).select("id").single();
    fail(error);
    const id = (data as { id: string }).id;
    await this.replaceTags(id, tagIds);
    await this.touch(actor, id, "dibuat", "Pelanggan ditambahkan", input.notes);
    return (await this.getCustomer(actor.organizationId, id)) as Customer;
  }

  async updateCustomer(actor: SessionUser, id: string, input: CustomerInput) {
    const current = await this.getCustomer(actor.organizationId, id);
    if (!current) throw new Error("Pelanggan tidak ditemukan.");
    const tagIds = await this.resolveTags(actor, input.tagIds, input.newTagName);
    fail((await this.supabase.from("customers").update({ name: input.name, phone: input.phone, email: input.email, whatsapp_number: input.whatsappNumber, owner_id: input.ownerId, source: input.source, stage: input.stage, city: input.city, notes: input.notes }).eq("id", id).eq("organization_id", actor.organizationId)).error);
    await this.replaceTags(id, tagIds);
    if (current.stage !== input.stage) await this.touch(actor, id, "perubahan_tahap", `Tahap menjadi ${stageLabels[input.stage]}`, null);
    return (await this.getCustomer(actor.organizationId, id)) as Customer;
  }

  async updateCustomerStage(actor: SessionUser, id: string, stage: CustomerStage) {
    const current = await this.getCustomer(actor.organizationId, id);
    if (!current) throw new Error("Pelanggan tidak ditemukan.");
    if (current.stage === stage) return;
    fail((await this.supabase.from("customers").update({ stage }).eq("id", id).eq("organization_id", actor.organizationId)).error);
    await this.touch(actor, id, "perubahan_tahap", `Tahap menjadi ${stageLabels[stage]}`, null);
  }

  async deleteCustomer(actor: SessionUser, id: string) {
    if (!canDeleteCustomers(actor.role)) throw new Error("Hanya admin yang dapat menghapus pelanggan.");
    fail((await this.supabase.from("customers").delete().eq("id", id).eq("organization_id", actor.organizationId)).error, "Gagal menghapus pelanggan.");
  }

  async listActivities(orgId: string, customerId: string) {
    const [{ data, error }, profiles] = await Promise.all([
      this.supabase.from("activities").select("*").eq("organization_id", orgId).eq("customer_id", customerId).order("created_at", { ascending: false }),
      this.profiles(orgId),
    ]);
    fail(error, "Gagal memuat riwayat.");
    return ((data ?? []) as { id: string; customer_id: string; actor_id: string | null; type: Activity["type"]; title: string; body: string | null; created_at: string }[]).map((row) => ({
      id: row.id, customerId: row.customer_id, actorId: row.actor_id, actorName: profiles.find((profile) => profile.id === row.actor_id)?.fullName ?? null, type: row.type, title: row.title, body: row.body, createdAt: row.created_at,
    }));
  }

  async addNote(actor: SessionUser, customerId: string, body: string) {
    if (!(await this.getCustomer(actor.organizationId, customerId))) throw new Error("Pelanggan tidak ditemukan.");
    await this.touch(actor, customerId, "catatan", "Catatan tim", body);
  }

  async listConversations(orgId: string, filters: ConversationFilters) {
    let query = this.supabase.from("conversations").select("*").eq("organization_id", orgId).order("last_message_at", { ascending: false }).limit(500);
    if (filters.status) query = query.eq("status", filters.status);
    if (filters.assigneeId) query = query.eq("assignee_id", filters.assigneeId);
    if (filters.customerId) query = query.eq("customer_id", filters.customerId);
    const { data, error } = await query;
    fail(error, "Gagal memuat percakapan.");
    let rows = (data ?? []) as Record<string, unknown>[];
    const customers = await this.customerNames(orgId, rows.map((row) => String(row.customer_id)));
    if (filters.q) {
      const needle = filters.q.toLowerCase();
      rows = rows.filter((row) => [customers.get(String(row.customer_id))?.name, row.subject, row.last_message_preview].some((value) => String(value ?? "").toLowerCase().includes(needle)));
    }
    const profiles = await this.profiles(orgId);
    return rows.map((row) => this.conversationItem(row, customers, profiles));
  }

  private async customerNames(orgId: string, ids: string[]) {
    const unique = [...new Set(ids)];
    if (unique.length === 0) return new Map<string, { name: string; stage: CustomerStage }>();
    const { data, error } = await this.supabase.from("customers").select("id, name, stage").eq("organization_id", orgId).in("id", unique);
    fail(error, "Gagal memuat pelanggan.");
    return new Map(((data ?? []) as { id: string; name: string; stage: CustomerStage }[]).map((row) => [row.id, { name: row.name, stage: row.stage }]));
  }

  private conversationItem(row: Record<string, unknown>, customers: Map<string, { name: string; stage: CustomerStage }>, profiles: Profile[]) {
    const customer = customers.get(String(row.customer_id));
    return {
      id: String(row.id),
      customerId: String(row.customer_id),
      customerName: customer?.name ?? "Pelanggan",
      customerStage: customer?.stage ?? "pengunjung" as const,
      channel: row.channel as Channel,
      status: row.status as ConversationStatus,
      assigneeId: (row.assignee_id as string | null) ?? null,
      assigneeName: profiles.find((profile) => profile.id === row.assignee_id)?.fullName ?? null,
      subject: (row.subject as string | null) ?? null,
      lastMessagePreview: (row.last_message_preview as string | null) ?? null,
      lastMessageAt: String(row.last_message_at),
      lastSenderType: row.last_sender_type as SenderType,
    };
  }

  async getConversation(orgId: string, id: string) {
    const { data, error } = await this.supabase.from("conversations").select("*").eq("organization_id", orgId).eq("id", id).maybeSingle();
    fail(error, "Gagal memuat percakapan.");
    if (!data) return null;
    const row = data as Record<string, unknown>;
    const [{ data: messages, error: messageError }, profiles, customers] = await Promise.all([
      this.supabase.from("messages").select("*").eq("conversation_id", id).order("created_at"),
      this.profiles(orgId),
      this.customerNames(orgId, [String(row.customer_id)]),
    ]);
    fail(messageError, "Gagal memuat pesan.");
    const item = this.conversationItem(row, customers, profiles);
    return {
      ...item,
      messages: ((messages ?? []) as Record<string, unknown>[]).map((message) => ({
        id: String(message.id),
        senderType: message.sender_type as SenderType,
        senderId: (message.sender_id as string | null) ?? null,
        senderName: message.sender_type === "customer" ? item.customerName : profiles.find((profile) => profile.id === message.sender_id)?.fullName ?? null,
        body: String(message.body),
        isInternalNote: Boolean(message.is_internal_note),
        channel: message.channel as Channel,
        createdAt: String(message.created_at),
      })),
    };
  }

  async sendMessage(actor: SessionUser, conversationId: string, body: string, kind: MessageKind) {
    const conversation = await this.getConversation(actor.organizationId, conversationId);
    if (!conversation) throw new Error("Percakapan tidak ditemukan.");
    const note = kind === "note";
    const senderType = kind === "customer" ? "customer" : "agent";
    fail((await this.supabase.from("messages").insert({ organization_id: actor.organizationId, conversation_id: conversationId, sender_type: senderType, sender_id: senderType === "agent" ? actor.id : null, body, is_internal_note: note, channel: note ? "in_app" : conversation.channel })).error, "Gagal mengirim pesan.");
    fail((await this.supabase.from("conversations").update({ last_message_at: new Date().toISOString(), last_sender_type: senderType, last_message_preview: note ? `Catatan: ${body.slice(0, 90)}` : body.slice(0, 120), status: conversation.status === "selesai" && !note ? "terbuka" : conversation.status }).eq("id", conversationId)).error);
    await this.touch(actor, conversation.customerId, note ? "catatan" : "pesan", note ? "Catatan internal" : kind === "customer" ? "Pesan pelanggan dicatat" : "Balasan tim", body);
  }

  async createConversation(actor: SessionUser, input: { customerId: string; channel: Channel; subject?: string | null }) {
    if (!(await this.getCustomer(actor.organizationId, input.customerId))) throw new Error("Pelanggan tidak ditemukan.");
    const { data, error } = await this.supabase.from("conversations").insert({ organization_id: actor.organizationId, customer_id: input.customerId, channel: input.channel, status: "terbuka", assignee_id: actor.id, subject: input.subject ?? null, last_sender_type: "system" }).select("id").single();
    fail(error);
    await this.touch(actor, input.customerId, "pesan", "Percakapan dimulai", input.subject ?? null);
    return (data as { id: string }).id;
  }

  async updateConversation(actor: SessionUser, id: string, patch: { status?: ConversationStatus; assigneeId?: string | null }) {
    const update: { status?: ConversationStatus; assignee_id?: string | null } = {};
    if (patch.status) update.status = patch.status;
    if (patch.assigneeId !== undefined) update.assignee_id = patch.assigneeId;
    fail((await this.supabase.from("conversations").update(update).eq("id", id).eq("organization_id", actor.organizationId)).error);
  }

  async listStages(orgId: string): Promise<PipelineStage[]> {
    const { data, error } = await this.supabase.from("pipeline_stages").select("*").eq("organization_id", orgId).order("position");
    fail(error, "Gagal memuat pipeline.");
    return ((data ?? []) as { id: string; organization_id: string; name: string; position: number; color: string; is_won: boolean; is_lost: boolean }[]).map((row) => ({
      id: row.id, organizationId: row.organization_id, name: row.name, position: row.position, color: row.color, isWon: row.is_won, isLost: row.is_lost,
    }));
  }

  async createStage(actor: SessionUser, input: { name: string; color: string }) {
    if (!canManageSettings(actor.role)) throw new Error("Hanya admin yang dapat mengubah pengaturan.");
    const name = input.name.trim();
    if (name.length < 2) throw new Error("Nama tahap minimal 2 karakter.");
    const stages = await this.listStages(actor.organizationId);
    const position = stages.reduce((max, stage) => Math.max(max, stage.position), -1) + 1;
    fail((await this.supabase.from("pipeline_stages").insert({ organization_id: actor.organizationId, name, position, color: input.color, is_won: false, is_lost: false })).error);
  }

  async updateStage(actor: SessionUser, id: string, input: { name: string; color: string; isWon: boolean; isLost: boolean }) {
    if (!canManageSettings(actor.role)) throw new Error("Hanya admin yang dapat mengubah pengaturan.");
    if (input.isWon && input.isLost) throw new Error("Tahap tidak bisa menang dan kalah sekaligus.");
    fail((await this.supabase.from("pipeline_stages").update({ name: input.name.trim(), color: input.color, is_won: input.isWon, is_lost: input.isLost }).eq("id", id).eq("organization_id", actor.organizationId)).error);
  }

  async moveStage(actor: SessionUser, id: string, direction: -1 | 1) {
    if (!canManageSettings(actor.role)) throw new Error("Hanya admin yang dapat mengubah pengaturan.");
    const stages = await this.listStages(actor.organizationId);
    const index = stages.findIndex((stage) => stage.id === id);
    const current = stages[index];
    const other = stages[index + direction];
    if (!current || !other) return;
    fail((await this.supabase.from("pipeline_stages").update({ position: 100000 + current.position }).eq("id", current.id)).error);
    fail((await this.supabase.from("pipeline_stages").update({ position: current.position }).eq("id", other.id)).error);
    fail((await this.supabase.from("pipeline_stages").update({ position: other.position }).eq("id", current.id)).error);
  }

  async deleteStage(actor: SessionUser, id: string) {
    if (!canManageSettings(actor.role)) throw new Error("Hanya admin yang dapat mengubah pengaturan.");
    const stages = await this.listStages(actor.organizationId);
    if (stages.length <= 1) throw new Error("Pipeline harus punya minimal satu tahap.");
    const { count, error } = await this.supabase.from("deals").select("id", { count: "exact", head: true }).eq("stage_id", id);
    fail(error);
    if ((count ?? 0) > 0) throw new Error("Pindahkan deal dari tahap ini sebelum menghapusnya.");
    fail((await this.supabase.from("pipeline_stages").delete().eq("id", id).eq("organization_id", actor.organizationId)).error);
  }

  async listDeals(orgId: string, filters: DealFilters): Promise<Deal[]> {
    let query = this.supabase.from("deals").select("*").eq("organization_id", orgId).order("updated_at", { ascending: false }).limit(500);
    if (filters.ownerId) query = query.eq("owner_id", filters.ownerId);
    if (filters.customerId) query = query.eq("customer_id", filters.customerId);
    const { data, error } = await query;
    fail(error, "Gagal memuat deal.");
    let rows = (data ?? []) as Record<string, unknown>[];
    const customers = await this.customerNames(orgId, rows.map((row) => String(row.customer_id)));
    if (filters.q) {
      const needle = filters.q.toLowerCase();
      rows = rows.filter((row) => [row.title, customers.get(String(row.customer_id))?.name].some((value) => String(value ?? "").toLowerCase().includes(needle)));
    }
    const [profiles, stages] = await Promise.all([this.profiles(orgId), this.listStages(orgId)]);
    return rows.map((row) => {
      const stage = stages.find((item) => item.id === row.stage_id);
      return {
        id: String(row.id), customerId: String(row.customer_id), customerName: customers.get(String(row.customer_id))?.name ?? "Pelanggan",
        title: String(row.title), valueIdr: money(row.value_idr as number | string), stageId: String(row.stage_id), stageName: stage?.name ?? "Tahap", stageColor: stage?.color ?? "#8AA392",
        isWon: stage?.isWon ?? false, isLost: stage?.isLost ?? false, ownerId: (row.owner_id as string | null) ?? null,
        ownerName: profiles.find((profile) => profile.id === row.owner_id)?.fullName ?? null, expectedCloseDate: (row.expected_close_date as string | null) ?? null,
        notes: (row.notes as string | null) ?? null, closedAt: (row.closed_at as string | null) ?? null, createdAt: String(row.created_at), updatedAt: String(row.updated_at),
      };
    });
  }

  private async closedAt(actor: SessionUser, stageId: string, current: string | null) {
    const stage = (await this.listStages(actor.organizationId)).find((item) => item.id === stageId);
    if (!stage) throw new Error("Tahap pipeline tidak ditemukan.");
    return { stage, closedAt: stage.isWon || stage.isLost ? current ?? new Date().toISOString() : null };
  }

  async createDeal(actor: SessionUser, input: DealInput) {
    if (!canManageDeals(actor.role)) throw new Error("Peran dukungan tidak dapat mengubah deal.");
    const { closedAt } = await this.closedAt(actor, input.stageId, null);
    const { data, error } = await this.supabase.from("deals").insert({ organization_id: actor.organizationId, customer_id: input.customerId, title: input.title, value_idr: input.valueIdr, stage_id: input.stageId, owner_id: input.ownerId, expected_close_date: input.expectedCloseDate, notes: input.notes, closed_at: closedAt }).select("id").single();
    fail(error);
    await this.touch(actor, input.customerId, "deal", `Deal dibuat: ${input.title}`, input.notes);
    return (data as { id: string }).id;
  }

  async updateDeal(actor: SessionUser, id: string, input: DealInput) {
    if (!canManageDeals(actor.role)) throw new Error("Peran dukungan tidak dapat mengubah deal.");
    const { data, error } = await this.supabase.from("deals").select("stage_id, closed_at").eq("id", id).eq("organization_id", actor.organizationId).maybeSingle();
    fail(error, "Deal tidak ditemukan.");
    if (!data) throw new Error("Deal tidak ditemukan.");
    const current = data as { stage_id: string; closed_at: string | null };
    const { closedAt } = await this.closedAt(actor, input.stageId, current.stage_id === input.stageId ? current.closed_at : null);
    fail((await this.supabase.from("deals").update({ customer_id: input.customerId, title: input.title, value_idr: input.valueIdr, stage_id: input.stageId, owner_id: input.ownerId, expected_close_date: input.expectedCloseDate, notes: input.notes, closed_at: current.stage_id === input.stageId ? current.closed_at : closedAt }).eq("id", id)).error);
    await this.touch(actor, input.customerId, "deal", `Deal diperbarui: ${input.title}`, null);
  }

  async moveDeal(actor: SessionUser, id: string, stageId: string) {
    if (!canManageDeals(actor.role)) throw new Error("Peran dukungan tidak dapat mengubah deal.");
    const { data, error } = await this.supabase.from("deals").select("customer_id, title, stage_id, closed_at").eq("id", id).eq("organization_id", actor.organizationId).maybeSingle();
    fail(error, "Deal tidak ditemukan.");
    if (!data) throw new Error("Deal tidak ditemukan.");
    const current = data as { customer_id: string; title: string; stage_id: string; closed_at: string | null };
    if (current.stage_id === stageId) return;
    const { stage, closedAt } = await this.closedAt(actor, stageId, current.closed_at);
    fail((await this.supabase.from("deals").update({ stage_id: stageId, closed_at: closedAt }).eq("id", id)).error);
    await this.touch(actor, current.customer_id, "deal", `Deal pindah ke ${stage.name}`, current.title);
  }

  async deleteDeal(actor: SessionUser, id: string) {
    if (!canManageDeals(actor.role)) throw new Error("Peran dukungan tidak dapat mengubah deal.");
    const { data, error } = await this.supabase.from("deals").select("customer_id, title").eq("id", id).eq("organization_id", actor.organizationId).maybeSingle();
    fail(error, "Deal tidak ditemukan.");
    if (!data) throw new Error("Deal tidak ditemukan.");
    const row = data as { customer_id: string; title: string };
    fail((await this.supabase.from("deals").delete().eq("id", id)).error);
    await this.touch(actor, row.customer_id, "deal", `Deal dihapus: ${row.title}`, null);
  }

  async listTickets(orgId: string, filters: TicketFilters): Promise<Ticket[]> {
    let query = this.supabase.from("tickets").select("*").eq("organization_id", orgId).order("updated_at", { ascending: false }).limit(500);
    if (filters.status) query = query.eq("status", filters.status);
    if (filters.priority) query = query.eq("priority", filters.priority);
    if (filters.assigneeId) query = query.eq("assignee_id", filters.assigneeId);
    if (filters.customerId) query = query.eq("customer_id", filters.customerId);
    const { data, error } = await query;
    fail(error, "Gagal memuat tiket.");
    let rows = (data ?? []) as Record<string, unknown>[];
    const customers = await this.customerNames(orgId, rows.map((row) => String(row.customer_id)));
    if (filters.q) {
      const needle = filters.q.toLowerCase();
      rows = rows.filter((row) => [row.title, row.description, customers.get(String(row.customer_id))?.name].some((value) => String(value ?? "").toLowerCase().includes(needle)));
    }
    const profiles = await this.profiles(orgId);
    return rows.map((row) => ({
      id: String(row.id), customerId: String(row.customer_id), customerName: customers.get(String(row.customer_id))?.name ?? "Pelanggan",
      title: String(row.title), description: (row.description as string | null) ?? null, status: row.status as TicketStatus, priority: row.priority as TicketPriority,
      assigneeId: (row.assignee_id as string | null) ?? null, assigneeName: profiles.find((profile) => profile.id === row.assignee_id)?.fullName ?? null,
      createdAt: String(row.created_at), updatedAt: String(row.updated_at),
    }));
  }

  async getTicket(orgId: string, id: string) {
    return (await this.listTickets(orgId, {})).find((ticket) => ticket.id === id) ?? null;
  }

  async createTicket(actor: SessionUser, input: TicketInput) {
    const { data, error } = await this.supabase.from("tickets").insert({ organization_id: actor.organizationId, customer_id: input.customerId, title: input.title, description: input.description, status: input.status, priority: input.priority, assignee_id: input.assigneeId }).select("id").single();
    fail(error);
    await this.touch(actor, input.customerId, "tiket", `Tiket dibuka: ${input.title}`, input.description);
    return (data as { id: string }).id;
  }

  async updateTicket(actor: SessionUser, id: string, input: TicketInput) {
    const current = await this.getTicket(actor.organizationId, id);
    if (!current) throw new Error("Tiket tidak ditemukan.");
    fail((await this.supabase.from("tickets").update({ customer_id: input.customerId, title: input.title, description: input.description, status: input.status, priority: input.priority, assignee_id: input.assigneeId }).eq("id", id).eq("organization_id", actor.organizationId)).error);
    if (current.status !== input.status) await this.touch(actor, input.customerId, "tiket", `Status tiket menjadi ${input.status}`, input.title);
  }

  async deleteTicket(actor: SessionUser, id: string) {
    if (!canDeleteTickets(actor.role)) throw new Error("Hanya admin yang dapat menghapus tiket.");
    fail((await this.supabase.from("tickets").delete().eq("id", id).eq("organization_id", actor.organizationId)).error);
  }

  async listFollowUps(orgId: string, filters: FollowUpFilters) {
    let query = this.supabase.from("follow_ups").select("*").eq("organization_id", orgId).order("due_at").limit(500);
    if (filters.assigneeId) query = query.eq("assignee_id", filters.assigneeId);
    if (filters.customerId) query = query.eq("customer_id", filters.customerId);
    if (filters.scope === "selesai") query = query.not("completed_at", "is", null);
    if (filters.scope === "terbuka" || filters.scope === "jatuh_tempo") query = query.is("completed_at", null);
    if (filters.scope === "jatuh_tempo") query = query.lte("due_at", endOfJakartaDay().toISOString());
    const { data, error } = await query;
    fail(error, "Gagal memuat tindak lanjut.");
    const rows = (data ?? []) as Record<string, unknown>[];
    const [profiles, customers, deals] = await Promise.all([
      this.profiles(orgId),
      this.customerNames(orgId, rows.map((row) => String(row.customer_id))),
      this.listDeals(orgId, {}),
    ]);
    const now = new Date();
    return rows
      .map((row) => ({
        id: String(row.id), customerId: String(row.customer_id), customerName: customers.get(String(row.customer_id))?.name ?? null,
        dealId: (row.deal_id as string | null) ?? null, dealTitle: deals.find((deal) => deal.id === row.deal_id)?.title ?? null,
        assigneeId: (row.assignee_id as string | null) ?? null, assigneeName: profiles.find((profile) => profile.id === row.assignee_id)?.fullName ?? null,
        title: String(row.title), notes: (row.notes as string | null) ?? null, dueAt: String(row.due_at), completedAt: (row.completed_at as string | null) ?? null,
        overdue: isOverdue(String(row.due_at), (row.completed_at as string | null) ?? null, now), createdAt: String(row.created_at),
      }))
      .sort((a, b) => Number(Boolean(a.completedAt)) - Number(Boolean(b.completedAt)) || a.dueAt.localeCompare(b.dueAt));
  }

  async createFollowUp(actor: SessionUser, input: FollowUpInput) {
    if (input.dealId && !(await this.listDeals(actor.organizationId, { customerId: input.customerId })).some((deal) => deal.id === input.dealId)) {
      throw new Error("Deal tidak sesuai dengan pelanggan.");
    }
    fail((await this.supabase.from("follow_ups").insert({ organization_id: actor.organizationId, customer_id: input.customerId, deal_id: input.dealId, assignee_id: input.assigneeId ?? actor.id, title: input.title, notes: input.notes, due_at: input.dueAt })).error);
    await this.touch(actor, input.customerId, "tindak_lanjut", `Tindak lanjut: ${input.title}`, input.notes);
  }

  async completeFollowUp(actor: SessionUser, id: string, done: boolean) {
    const { data, error } = await this.supabase.from("follow_ups").select("customer_id, title").eq("id", id).eq("organization_id", actor.organizationId).maybeSingle();
    fail(error, "Tindak lanjut tidak ditemukan.");
    if (!data) throw new Error("Tindak lanjut tidak ditemukan.");
    const row = data as { customer_id: string; title: string };
    fail((await this.supabase.from("follow_ups").update({ completed_at: done ? new Date().toISOString() : null }).eq("id", id)).error);
    await this.touch(actor, row.customer_id, "tindak_lanjut", done ? `Tindak lanjut selesai: ${row.title}` : `Tindak lanjut dibuka lagi: ${row.title}`, null);
  }

  async dashboard(orgId: string) {
    const now = new Date();
    const [customers, deals, stages, followUps, conversations, goal] = await Promise.all([
      this.listCustomers(orgId, {}),
      this.listDeals(orgId, {}),
      this.listStages(orgId),
      this.listFollowUps(orgId, { scope: "semua" }),
      this.listConversations(orgId, {}),
      this.supabase.from("sales_goals").select("target_idr").eq("organization_id", orgId).eq("period_month", jakartaMonthKey(now)).maybeSingle(),
    ]);
    fail(goal.error, "Gagal memuat target.");
    const target = goal.data as { target_idr: number | string } | null;
    return buildDashboard({ customers, deals, stages, followUps, conversations, goalTarget: target ? money(target.target_idr) : 0, now });
  }

  async setGoal(actor: SessionUser, targetIdr: number) {
    if (!canManageSettings(actor.role)) throw new Error("Hanya admin yang dapat mengubah pengaturan.");
    if (!Number.isSafeInteger(targetIdr) || targetIdr < 0) throw new Error("Target penjualan tidak valid.");
    const period = jakartaMonthKey();
    const { data, error } = await this.supabase.from("sales_goals").select("id").eq("organization_id", actor.organizationId).eq("period_month", period).maybeSingle();
    fail(error);
    if (data) fail((await this.supabase.from("sales_goals").update({ target_idr: targetIdr }).eq("id", (data as { id: string }).id)).error);
    else fail((await this.supabase.from("sales_goals").insert({ organization_id: actor.organizationId, period_month: period, target_idr: targetIdr })).error);
  }
}
