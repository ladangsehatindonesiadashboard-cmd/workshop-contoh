import { randomInviteCode } from "@/lib/code";
import { isDueByEndOfToday, isOverdue, jakartaMonthKey } from "@/lib/format";
import { TAG_COLORS, stageLabels } from "@/lib/labels";
import { buildDashboard } from "@/lib/metrics";
import { canDeleteCustomers, canDeleteTickets, canManageDeals, canManageSettings } from "@/lib/permissions";
import type { CrmRepository } from "@/lib/repository";
import type { Activity, ConversationFilters, CustomerFilters, CustomerInput, CustomerStage, DealFilters, DealInput, FollowUpFilters, FollowUpInput, MessageKind, PipelineStage, SessionUser, TicketFilters, TicketInput } from "@/lib/types";
import { readDemoDb, updateDemoDb } from "@/lib/demo/db";
import type { DemoCustomer, DemoDB, DemoUser } from "@/lib/demo/types";

function usersOf(db: DemoDB, orgId: string) {
  return db.users.filter((user) => user.organizationId === orgId);
}
function nameOf(users: DemoUser[], id: string | null) {
  return id ? users.find((user) => user.id === id)?.fullName ?? null : null;
}
function assertAdmin(actor: SessionUser) {
  if (!canManageSettings(actor.role)) throw new Error("Hanya admin yang dapat mengubah pengaturan.");
}
function assertDealWriter(actor: SessionUser) {
  if (!canManageDeals(actor.role)) throw new Error("Peran dukungan tidak dapat mengubah deal.");
}
function mustCustomer(db: DemoDB, orgId: string, id: string) {
  const customer = db.customers.find((row) => row.id === id && row.organizationId === orgId);
  if (!customer) throw new Error("Pelanggan tidak ditemukan.");
  return customer;
}
function assertOwner(db: DemoDB, orgId: string, ownerId: string | null) {
  if (ownerId && !db.users.some((user) => user.id === ownerId && user.organizationId === orgId)) {
    throw new Error("Pemilik tidak ditemukan di tim ini.");
  }
}
function addActivity(db: DemoDB, orgId: string, customerId: string, actorId: string, type: Activity["type"], title: string, body: string | null) {
  db.activities.push({ id: crypto.randomUUID(), organizationId: orgId, customerId, actorId, type, title, body, createdAt: new Date().toISOString() });
  const customer = db.customers.find((row) => row.id === customerId);
  if (customer) customer.updatedAt = new Date().toISOString();
}
function resolveTags(db: DemoDB, actor: SessionUser, tagIds: string[], newTagName: string | null) {
  const tags = db.tags.filter((tag) => tag.organizationId === actor.organizationId);
  const selected = tagIds.filter((id) => tags.some((tag) => tag.id === id));
  if (!newTagName) return selected;
  const existing = tags.find((tag) => tag.name.toLowerCase() === newTagName.toLowerCase());
  if (existing) {
    if (!selected.includes(existing.id)) selected.push(existing.id);
    return selected;
  }
  const created = { id: crypto.randomUUID(), organizationId: actor.organizationId, name: newTagName, color: TAG_COLORS[tags.length % TAG_COLORS.length] ?? "#2F6F4E" };
  db.tags.push(created);
  selected.push(created.id);
  return selected;
}
function matches(values: Array<string | null | undefined>, q: string) {
  if (!q) return true;
  const needle = q.toLowerCase();
  return values.some((value) => value?.toLowerCase().includes(needle));
}
function toCustomer(db: DemoDB, row: DemoCustomer) {
  const users = usersOf(db, row.organizationId);
  return {
    ...row,
    ownerName: nameOf(users, row.ownerId),
    tags: row.tagIds.flatMap((id) => {
      const tag = db.tags.find((item) => item.id === id);
      return tag ? [tag] : [];
    }),
  };
}
function toDeal(db: DemoDB, row: DemoDB["deals"][number]) {
  const stage = db.stages.find((item) => item.id === row.stageId);
  return {
    id: row.id,
    customerId: row.customerId,
    customerName: db.customers.find((item) => item.id === row.customerId)?.name ?? "Pelanggan",
    title: row.title,
    valueIdr: row.valueIdr,
    stageId: row.stageId,
    stageName: stage?.name ?? "Tahap",
    stageColor: stage?.color ?? "#8AA392",
    isWon: stage?.isWon ?? false,
    isLost: stage?.isLost ?? false,
    ownerId: row.ownerId,
    ownerName: nameOf(usersOf(db, row.organizationId), row.ownerId),
    expectedCloseDate: row.expectedCloseDate,
    notes: row.notes,
    closedAt: row.closedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
function toConversation(db: DemoDB, row: DemoDB["conversations"][number]) {
  const customer = db.customers.find((item) => item.id === row.customerId);
  return {
    id: row.id,
    customerId: row.customerId,
    customerName: customer?.name ?? "Pelanggan",
    customerStage: customer?.stage ?? "pengunjung" as const,
    channel: row.channel,
    status: row.status,
    assigneeId: row.assigneeId,
    assigneeName: nameOf(usersOf(db, row.organizationId), row.assigneeId),
    subject: row.subject,
    lastMessagePreview: row.lastMessagePreview,
    lastMessageAt: row.lastMessageAt,
    lastSenderType: row.lastSenderType,
  };
}

export const demoRepository: CrmRepository = {
  async counts(orgId) {
    const db = await readDemoDb();
    const now = new Date();
    return {
      openConversations: db.conversations.filter((row) => row.organizationId === orgId && row.status === "terbuka").length,
      dueFollowUps: db.followUps.filter((row) => row.organizationId === orgId && isDueByEndOfToday(row.dueAt, row.completedAt, now)).length,
    };
  },
  async listProfiles(orgId) {
    const db = await readDemoDb();
    return usersOf(db, orgId)
      .sort((a, b) => a.fullName.localeCompare(b.fullName, "id"))
      .map((user) => ({ id: user.id, organizationId: user.organizationId, fullName: user.fullName, email: user.email, role: user.role, createdAt: user.createdAt }));
  },
  async updateProfileRole(actor, profileId, role) {
    assertAdmin(actor);
    await updateDemoDb((db) => {
      const target = db.users.find((user) => user.id === profileId && user.organizationId === actor.organizationId);
      if (!target) throw new Error("Anggota tim tidak ditemukan.");
      if (target.role === "admin" && role !== "admin" && db.users.filter((user) => user.organizationId === actor.organizationId && user.role === "admin").length <= 1) {
        throw new Error("Harus ada minimal satu admin.");
      }
      target.role = role;
    });
  },
  async getOrganization(orgId) {
    const db = await readDemoDb();
    const org = db.organizations.find((row) => row.id === orgId);
    if (!org) throw new Error("Organisasi tidak ditemukan.");
    return org;
  },
  async updateOrganization(actor, name) {
    assertAdmin(actor);
    const cleaned = name.trim();
    if (cleaned.length < 2) throw new Error("Nama organisasi minimal 2 karakter.");
    await updateDemoDb((db) => {
      const org = db.organizations.find((row) => row.id === actor.organizationId);
      if (!org) throw new Error("Organisasi tidak ditemukan.");
      org.name = cleaned;
    });
  },
  async regenerateInvite(actor) {
    assertAdmin(actor);
    return updateDemoDb((db) => {
      const org = db.organizations.find((row) => row.id === actor.organizationId);
      if (!org) throw new Error("Organisasi tidak ditemukan.");
      let code = randomInviteCode();
      while (db.organizations.some((row) => row.inviteCode === code)) code = randomInviteCode();
      org.inviteCode = code;
      return code;
    });
  },
  async listTags(orgId) {
    const db = await readDemoDb();
    return db.tags.filter((tag) => tag.organizationId === orgId).sort((a, b) => a.name.localeCompare(b.name, "id"));
  },
  async listCustomers(orgId, filters: CustomerFilters) {
    const db = await readDemoDb();
    return db.customers
      .filter((row) => row.organizationId === orgId)
      .filter((row) => !filters.stage || row.stage === filters.stage)
      .filter((row) => !filters.ownerId || row.ownerId === filters.ownerId)
      .filter((row) => !filters.tagId || row.tagIds.includes(filters.tagId))
      .filter((row) => matches([row.name, row.phone, row.email, row.whatsappNumber, row.city], filters.q ?? ""))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 500)
      .map((row) => toCustomer(db, row));
  },
  async getCustomer(orgId, id) {
    const db = await readDemoDb();
    const row = db.customers.find((item) => item.id === id && item.organizationId === orgId);
    return row ? toCustomer(db, row) : null;
  },
  async createCustomer(actor, input: CustomerInput) {
    return updateDemoDb((db) => {
      assertOwner(db, actor.organizationId, input.ownerId);
      const now = new Date().toISOString();
      const row: DemoCustomer = { id: crypto.randomUUID(), organizationId: actor.organizationId, name: input.name, phone: input.phone, email: input.email, whatsappNumber: input.whatsappNumber, ownerId: input.ownerId, source: input.source, stage: input.stage, city: input.city, notes: input.notes, tagIds: resolveTags(db, actor, input.tagIds, input.newTagName), createdAt: now, updatedAt: now };
      db.customers.push(row);
      addActivity(db, actor.organizationId, row.id, actor.id, "dibuat", "Pelanggan ditambahkan", input.notes);
      return toCustomer(db, row);
    });
  },
  async updateCustomer(actor, id, input) {
    return updateDemoDb((db) => {
      const row = mustCustomer(db, actor.organizationId, id);
      assertOwner(db, actor.organizationId, input.ownerId);
      const previous = row.stage;
      Object.assign(row, { name: input.name, phone: input.phone, email: input.email, whatsappNumber: input.whatsappNumber, ownerId: input.ownerId, source: input.source, stage: input.stage, city: input.city, notes: input.notes, tagIds: resolveTags(db, actor, input.tagIds, input.newTagName), updatedAt: new Date().toISOString() });
      if (previous !== input.stage) addActivity(db, actor.organizationId, row.id, actor.id, "perubahan_tahap", `Tahap menjadi ${stageLabels[input.stage]}`, null);
      return toCustomer(db, row);
    });
  },
  async updateCustomerStage(actor, id, stage: CustomerStage) {
    await updateDemoDb((db) => {
      const row = mustCustomer(db, actor.organizationId, id);
      if (row.stage === stage) return;
      row.stage = stage;
      row.updatedAt = new Date().toISOString();
      addActivity(db, actor.organizationId, row.id, actor.id, "perubahan_tahap", `Tahap menjadi ${stageLabels[stage]}`, null);
    });
  },
  async deleteCustomer(actor, id) {
    if (!canDeleteCustomers(actor.role)) throw new Error("Hanya admin yang dapat menghapus pelanggan.");
    await updateDemoDb((db) => {
      mustCustomer(db, actor.organizationId, id);
      const conversationIds = new Set(db.conversations.filter((row) => row.customerId === id).map((row) => row.id));
      db.messages = db.messages.filter((row) => !conversationIds.has(row.conversationId));
      db.conversations = db.conversations.filter((row) => row.customerId !== id);
      db.activities = db.activities.filter((row) => row.customerId !== id);
      db.followUps = db.followUps.filter((row) => row.customerId !== id);
      db.tickets = db.tickets.filter((row) => row.customerId !== id);
      db.deals = db.deals.filter((row) => row.customerId !== id);
      db.customers = db.customers.filter((row) => row.id !== id);
    });
  },
  async listActivities(orgId, customerId) {
    const db = await readDemoDb();
    const users = usersOf(db, orgId);
    return db.activities
      .filter((row) => row.organizationId === orgId && row.customerId === customerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((row) => ({ id: row.id, customerId: row.customerId, actorId: row.actorId, actorName: nameOf(users, row.actorId), type: row.type, title: row.title, body: row.body, createdAt: row.createdAt }));
  },
  async addNote(actor, customerId, body) {
    await updateDemoDb((db) => {
      mustCustomer(db, actor.organizationId, customerId);
      addActivity(db, actor.organizationId, customerId, actor.id, "catatan", "Catatan tim", body);
    });
  },
  async listConversations(orgId, filters: ConversationFilters) {
    const db = await readDemoDb();
    return db.conversations
      .filter((row) => row.organizationId === orgId)
      .filter((row) => !filters.status || row.status === filters.status)
      .filter((row) => !filters.assigneeId || row.assigneeId === filters.assigneeId)
      .filter((row) => !filters.customerId || row.customerId === filters.customerId)
      .filter((row) => matches([db.customers.find((item) => item.id === row.customerId)?.name, row.subject, row.lastMessagePreview], filters.q ?? ""))
      .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt))
      .slice(0, 500)
      .map((row) => toConversation(db, row));
  },
  async getConversation(orgId, id) {
    const db = await readDemoDb();
    const row = db.conversations.find((item) => item.id === id && item.organizationId === orgId);
    if (!row) return null;
    const users = usersOf(db, orgId);
    const summary = toConversation(db, row);
    return {
      ...summary,
      messages: db.messages
        .filter((item) => item.conversationId === id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((item) => ({
          id: item.id,
          senderType: item.senderType,
          senderId: item.senderId,
          senderName: item.senderType === "customer" ? summary.customerName : nameOf(users, item.senderId),
          body: item.body,
          isInternalNote: item.isInternalNote,
          channel: item.channel,
          createdAt: item.createdAt,
        })),
    };
  },
  async sendMessage(actor, conversationId, body, kind: MessageKind) {
    await updateDemoDb((db) => {
      const conversation = db.conversations.find((row) => row.id === conversationId && row.organizationId === actor.organizationId);
      if (!conversation) throw new Error("Percakapan tidak ditemukan.");
      const note = kind === "note";
      const senderType = kind === "customer" ? "customer" : "agent";
      const now = new Date().toISOString();
      db.messages.push({ id: crypto.randomUUID(), organizationId: actor.organizationId, conversationId, senderType, senderId: senderType === "agent" ? actor.id : null, body, isInternalNote: note, channel: note ? "in_app" : conversation.channel, createdAt: now });
      conversation.lastMessageAt = now;
      conversation.lastSenderType = senderType;
      conversation.lastMessagePreview = note ? `Catatan: ${body.slice(0, 90)}` : body.slice(0, 120);
      if (conversation.status === "selesai" && !note) conversation.status = "terbuka";
      addActivity(db, actor.organizationId, conversation.customerId, actor.id, note ? "catatan" : "pesan", note ? "Catatan internal" : kind === "customer" ? "Pesan pelanggan dicatat" : "Balasan tim", body);
    });
  },
  async createConversation(actor, input) {
    return updateDemoDb((db) => {
      mustCustomer(db, actor.organizationId, input.customerId);
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      db.conversations.push({ id, organizationId: actor.organizationId, customerId: input.customerId, channel: input.channel, status: "terbuka", assigneeId: actor.id, subject: input.subject ?? null, lastMessagePreview: null, lastMessageAt: now, lastSenderType: "system", createdAt: now });
      addActivity(db, actor.organizationId, input.customerId, actor.id, "pesan", "Percakapan dimulai", input.subject ?? null);
      return id;
    });
  },
  async updateConversation(actor, id, patch) {
    await updateDemoDb((db) => {
      const row = db.conversations.find((item) => item.id === id && item.organizationId === actor.organizationId);
      if (!row) throw new Error("Percakapan tidak ditemukan.");
      if (patch.assigneeId !== undefined) {
        assertOwner(db, actor.organizationId, patch.assigneeId);
        row.assigneeId = patch.assigneeId;
      }
      if (patch.status) row.status = patch.status;
    });
  },
  async listStages(orgId) {
    const db = await readDemoDb();
    return db.stages.filter((row) => row.organizationId === orgId).sort((a, b) => a.position - b.position);
  },
  async createStage(actor, input) {
    assertAdmin(actor);
    const name = input.name.trim();
    if (name.length < 2) throw new Error("Nama tahap minimal 2 karakter.");
    await updateDemoDb((db) => {
      const position = db.stages.filter((row) => row.organizationId === actor.organizationId).reduce((max, row) => Math.max(max, row.position), -1) + 1;
      db.stages.push({ id: crypto.randomUUID(), organizationId: actor.organizationId, name, position, color: input.color, isWon: false, isLost: false });
    });
  },
  async updateStage(actor, id, input) {
    assertAdmin(actor);
    if (input.isWon && input.isLost) throw new Error("Tahap tidak bisa menang dan kalah sekaligus.");
    const name = input.name.trim();
    if (name.length < 2) throw new Error("Nama tahap minimal 2 karakter.");
    await updateDemoDb((db) => {
      const stage = db.stages.find((row) => row.id === id && row.organizationId === actor.organizationId);
      if (!stage) throw new Error("Tahap tidak ditemukan.");
      stage.name = name;
      stage.color = input.color;
      stage.isWon = input.isWon;
      stage.isLost = input.isLost;
    });
  },
  async moveStage(actor, id, direction) {
    assertAdmin(actor);
    await updateDemoDb((db) => {
      const stages = db.stages.filter((row) => row.organizationId === actor.organizationId).sort((a, b) => a.position - b.position);
      const index = stages.findIndex((row) => row.id === id);
      const target = index + direction;
      const current = stages[index];
      const other = stages[target];
      if (!current || !other) return;
      const position = current.position;
      current.position = other.position;
      other.position = position;
    });
  },
  async deleteStage(actor, id) {
    assertAdmin(actor);
    await updateDemoDb((db) => {
      const stages = db.stages.filter((row) => row.organizationId === actor.organizationId);
      if (stages.length <= 1) throw new Error("Pipeline harus punya minimal satu tahap.");
      if (db.deals.some((deal) => deal.stageId === id && deal.organizationId === actor.organizationId)) throw new Error("Pindahkan deal dari tahap ini sebelum menghapusnya.");
      db.stages = db.stages.filter((row) => row.id !== id);
    });
  },
  async listDeals(orgId, filters: DealFilters) {
    const db = await readDemoDb();
    return db.deals
      .filter((row) => row.organizationId === orgId)
      .filter((row) => !filters.ownerId || row.ownerId === filters.ownerId)
      .filter((row) => !filters.customerId || row.customerId === filters.customerId)
      .filter((row) => matches([row.title, db.customers.find((item) => item.id === row.customerId)?.name], filters.q ?? ""))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 500)
      .map((row) => toDeal(db, row));
  },
  async createDeal(actor, input: DealInput) {
    assertDealWriter(actor);
    return updateDemoDb((db) => {
      mustCustomer(db, actor.organizationId, input.customerId);
      const stage = db.stages.find((row) => row.id === input.stageId && row.organizationId === actor.organizationId);
      if (!stage) throw new Error("Tahap pipeline tidak ditemukan.");
      assertOwner(db, actor.organizationId, input.ownerId);
      const now = new Date().toISOString();
      const row = { id: crypto.randomUUID(), organizationId: actor.organizationId, customerId: input.customerId, title: input.title, valueIdr: input.valueIdr, stageId: input.stageId, ownerId: input.ownerId, expectedCloseDate: input.expectedCloseDate, notes: input.notes, closedAt: stage.isWon || stage.isLost ? now : null, createdAt: now, updatedAt: now };
      db.deals.push(row);
      addActivity(db, actor.organizationId, input.customerId, actor.id, "deal", `Deal dibuat: ${input.title}`, input.notes);
      return row.id;
    });
  },
  async updateDeal(actor, id, input) {
    assertDealWriter(actor);
    await updateDemoDb((db) => {
      const row = db.deals.find((deal) => deal.id === id && deal.organizationId === actor.organizationId);
      if (!row) throw new Error("Deal tidak ditemukan.");
      const stage = db.stages.find((item) => item.id === input.stageId && item.organizationId === actor.organizationId);
      if (!stage) throw new Error("Tahap pipeline tidak ditemukan.");
      mustCustomer(db, actor.organizationId, input.customerId);
      assertOwner(db, actor.organizationId, input.ownerId);
      const previous = row.stageId;
      Object.assign(row, input, { updatedAt: new Date().toISOString() });
      if (previous !== input.stageId) row.closedAt = stage.isWon || stage.isLost ? row.closedAt ?? new Date().toISOString() : null;
      addActivity(db, actor.organizationId, row.customerId, actor.id, "deal", `Deal diperbarui: ${row.title}`, null);
    });
  },
  async moveDeal(actor, id, stageId) {
    assertDealWriter(actor);
    await updateDemoDb((db) => {
      const row = db.deals.find((deal) => deal.id === id && deal.organizationId === actor.organizationId);
      if (!row) throw new Error("Deal tidak ditemukan.");
      const stage = db.stages.find((item) => item.id === stageId && item.organizationId === actor.organizationId) as PipelineStage | undefined;
      if (!stage) throw new Error("Tahap pipeline tidak ditemukan.");
      if (row.stageId === stageId) return;
      row.stageId = stageId;
      row.closedAt = stage.isWon || stage.isLost ? row.closedAt ?? new Date().toISOString() : null;
      row.updatedAt = new Date().toISOString();
      addActivity(db, actor.organizationId, row.customerId, actor.id, "deal", `Deal pindah ke ${stage.name}`, row.title);
    });
  },
  async deleteDeal(actor, id) {
    assertDealWriter(actor);
    await updateDemoDb((db) => {
      const row = db.deals.find((deal) => deal.id === id && deal.organizationId === actor.organizationId);
      if (!row) throw new Error("Deal tidak ditemukan.");
      for (const follow of db.followUps) if (follow.dealId === id) follow.dealId = null;
      db.deals = db.deals.filter((deal) => deal.id !== id);
      addActivity(db, actor.organizationId, row.customerId, actor.id, "deal", `Deal dihapus: ${row.title}`, null);
    });
  },
  async listTickets(orgId, filters: TicketFilters) {
    const db = await readDemoDb();
    return db.tickets
      .filter((row) => row.organizationId === orgId)
      .filter((row) => !filters.status || row.status === filters.status)
      .filter((row) => !filters.priority || row.priority === filters.priority)
      .filter((row) => !filters.assigneeId || row.assigneeId === filters.assigneeId)
      .filter((row) => !filters.customerId || row.customerId === filters.customerId)
      .filter((row) => matches([row.title, row.description, db.customers.find((item) => item.id === row.customerId)?.name], filters.q ?? ""))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((row) => ({
        id: row.id,
        customerId: row.customerId,
        customerName: db.customers.find((item) => item.id === row.customerId)?.name ?? "Pelanggan",
        title: row.title,
        description: row.description,
        status: row.status,
        priority: row.priority,
        assigneeId: row.assigneeId,
        assigneeName: nameOf(usersOf(db, orgId), row.assigneeId),
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }));
  },
  async getTicket(orgId, id) {
    const tickets = await this.listTickets(orgId, {});
    return tickets.find((ticket) => ticket.id === id) ?? null;
  },
  async createTicket(actor, input: TicketInput) {
    return updateDemoDb((db) => {
      mustCustomer(db, actor.organizationId, input.customerId);
      assertOwner(db, actor.organizationId, input.assigneeId);
      const now = new Date().toISOString();
      const id = crypto.randomUUID();
      db.tickets.push({ id, organizationId: actor.organizationId, ...input, createdAt: now, updatedAt: now });
      addActivity(db, actor.organizationId, input.customerId, actor.id, "tiket", `Tiket dibuka: ${input.title}`, input.description);
      return id;
    });
  },
  async updateTicket(actor, id, input) {
    await updateDemoDb((db) => {
      const row = db.tickets.find((item) => item.id === id && item.organizationId === actor.organizationId);
      if (!row) throw new Error("Tiket tidak ditemukan.");
      mustCustomer(db, actor.organizationId, input.customerId);
      assertOwner(db, actor.organizationId, input.assigneeId);
      const previous = row.status;
      Object.assign(row, input, { updatedAt: new Date().toISOString() });
      if (previous !== input.status) addActivity(db, actor.organizationId, row.customerId, actor.id, "tiket", `Status tiket menjadi ${input.status}`, row.title);
    });
  },
  async deleteTicket(actor, id) {
    if (!canDeleteTickets(actor.role)) throw new Error("Hanya admin yang dapat menghapus tiket.");
    await updateDemoDb((db) => {
      if (!db.tickets.some((item) => item.id === id && item.organizationId === actor.organizationId)) throw new Error("Tiket tidak ditemukan.");
      db.tickets = db.tickets.filter((item) => item.id !== id);
    });
  },
  async listFollowUps(orgId, filters: FollowUpFilters) {
    const db = await readDemoDb();
    const now = new Date();
    return db.followUps
      .filter((row) => row.organizationId === orgId)
      .filter((row) => !filters.assigneeId || row.assigneeId === filters.assigneeId)
      .filter((row) => !filters.customerId || row.customerId === filters.customerId)
      .filter((row) => {
        if (!filters.scope || filters.scope === "semua") return true;
        if (filters.scope === "selesai") return Boolean(row.completedAt);
        if (filters.scope === "jatuh_tempo") return isDueByEndOfToday(row.dueAt, row.completedAt, now);
        return !row.completedAt;
      })
      .sort((a, b) => Number(Boolean(a.completedAt)) - Number(Boolean(b.completedAt)) || a.dueAt.localeCompare(b.dueAt))
      .map((row) => ({
        id: row.id,
        customerId: row.customerId,
        customerName: db.customers.find((item) => item.id === row.customerId)?.name ?? null,
        dealId: row.dealId,
        dealTitle: db.deals.find((item) => item.id === row.dealId)?.title ?? null,
        assigneeId: row.assigneeId,
        assigneeName: nameOf(usersOf(db, orgId), row.assigneeId),
        title: row.title,
        notes: row.notes,
        dueAt: row.dueAt,
        completedAt: row.completedAt,
        overdue: isOverdue(row.dueAt, row.completedAt, now),
        createdAt: row.createdAt,
      }));
  },
  async createFollowUp(actor, input: FollowUpInput) {
    await updateDemoDb((db) => {
      mustCustomer(db, actor.organizationId, input.customerId);
      assertOwner(db, actor.organizationId, input.assigneeId);
      if (input.dealId && !db.deals.some((deal) => deal.id === input.dealId && deal.customerId === input.customerId && deal.organizationId === actor.organizationId)) {
        throw new Error("Deal tidak sesuai dengan pelanggan.");
      }
      db.followUps.push({ id: crypto.randomUUID(), organizationId: actor.organizationId, customerId: input.customerId, dealId: input.dealId, assigneeId: input.assigneeId ?? actor.id, title: input.title, notes: input.notes, dueAt: input.dueAt, completedAt: null, createdAt: new Date().toISOString() });
      addActivity(db, actor.organizationId, input.customerId, actor.id, "tindak_lanjut", `Tindak lanjut: ${input.title}`, input.notes);
    });
  },
  async completeFollowUp(actor, id, done) {
    await updateDemoDb((db) => {
      const row = db.followUps.find((item) => item.id === id && item.organizationId === actor.organizationId);
      if (!row) throw new Error("Tindak lanjut tidak ditemukan.");
      row.completedAt = done ? new Date().toISOString() : null;
      addActivity(db, actor.organizationId, row.customerId, actor.id, "tindak_lanjut", done ? `Tindak lanjut selesai: ${row.title}` : `Tindak lanjut dibuka lagi: ${row.title}`, null);
    });
  },
  async dashboard(orgId) {
    const db = await readDemoDb();
    const now = new Date();
    const goal = db.goals.find((row) => row.organizationId === orgId && row.periodMonth === jakartaMonthKey(now));
    return buildDashboard({
      customers: db.customers.filter((row) => row.organizationId === orgId),
      deals: db.deals.filter((row) => row.organizationId === orgId),
      stages: db.stages.filter((row) => row.organizationId === orgId),
      followUps: await this.listFollowUps(orgId, { scope: "semua" }),
      conversations: db.conversations.filter((row) => row.organizationId === orgId).map((row) => toConversation(db, row)),
      goalTarget: goal?.targetIdr ?? 0,
      now,
    });
  },
  async setGoal(actor, targetIdr) {
    assertAdmin(actor);
    if (!Number.isSafeInteger(targetIdr) || targetIdr < 0) throw new Error("Target penjualan tidak valid.");
    await updateDemoDb((db) => {
      const periodMonth = jakartaMonthKey();
      const existing = db.goals.find((row) => row.organizationId === actor.organizationId && row.periodMonth === periodMonth);
      if (existing) existing.targetIdr = targetIdr;
      else db.goals.push({ id: crypto.randomUUID(), organizationId: actor.organizationId, periodMonth, targetIdr });
    });
  },
};
