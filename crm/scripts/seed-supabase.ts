import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { buildSeed, DEMO_ACCOUNTS, DEMO_INVITE, DEMO_PASSWORD, type SeedIds } from "../src/lib/demo/seed";

function loadEnv(file: string) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnv(".env.local");
loadEnv(".env");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!url || url.includes("your-project") || !serviceKey || serviceKey.includes("your-service")) {
  console.error("Isi NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di .env.local sebelum seed.");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUser(email: string) {
  const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (error) throw error;
  return data.users.find((user) => user.email?.toLowerCase() === email) ?? null;
}

async function ensureUser(email: string, name: string, metadata: Record<string, string>) {
  const existing = await findUser(email);
  if (existing) return existing;
  const { data, error } = await supabase.auth.admin.createUser({ email, password: DEMO_PASSWORD, email_confirm: true, user_metadata: { full_name: name, ...metadata } });
  if (error || !data.user) throw error ?? new Error(`Gagal membuat ${email}`);
  return data.user;
}

function fail(error: { message: string } | null, label: string) {
  if (error) throw new Error(`${label}: ${error.message}`);
}

async function main() {
  const adminAccount = DEMO_ACCOUNTS[0];
  const admin = await ensureUser(adminAccount.email, adminAccount.name, { organization_name: "Ladang Sehat Indonesia" });
  const { data: adminProfile, error: profileError } = await supabase.from("profiles").select("organization_id").eq("id", admin.id).single();
  if (profileError || !adminProfile) throw new Error("Profil admin tidak terbentuk. Pastikan migrasi SQL sudah dijalankan.");
  const orgId = (adminProfile as { organization_id: string }).organization_id;
  const invite = await supabase.from("organizations").update({ name: "Ladang Sehat Indonesia", invite_code: DEMO_INVITE }).eq("id", orgId);
  if (invite.error) console.warn(`Kode undangan tidak diubah (${invite.error.message}).`);

  const ids: SeedIds = { org: orgId, rina: admin.id, dimas: "", intan: "", farah: "" };
  for (const account of DEMO_ACCOUNTS.slice(1)) {
    const user = await ensureUser(account.email, account.name, { invite_code: DEMO_INVITE, role: account.role });
    const { data: profile, error } = await supabase.from("profiles").select("organization_id").eq("id", user.id).single();
    if (error || !profile) throw new Error(`Profil ${account.email} tidak terbentuk.`);
    if ((profile as { organization_id: string }).organization_id !== orgId) throw new Error(`${account.email} berada di organisasi lain.`);
    fail((await supabase.from("profiles").update({ role: account.role }).eq("id", user.id)).error, "Peran");
    if (account.email.startsWith("dimas")) ids.dimas = user.id;
    if (account.email.startsWith("intan")) ids.intan = user.id;
    if (account.role === "support") ids.farah = user.id;
  }

  const seed = buildSeed(ids);
  fail((await supabase.from("customers").delete().eq("organization_id", orgId)).error, "Hapus pelanggan");
  fail((await supabase.from("pipeline_stages").delete().eq("organization_id", orgId)).error, "Hapus tahap");
  fail((await supabase.from("tags").delete().eq("organization_id", orgId)).error, "Hapus label");
  fail((await supabase.from("sales_goals").delete().eq("organization_id", orgId)).error, "Hapus target");

  fail((await supabase.from("tags").insert(seed.tags.map((tag) => ({ id: tag.id, organization_id: orgId, name: tag.name, color: tag.color })))).error, "Label");
  fail((await supabase.from("pipeline_stages").insert(seed.stages.map((stage) => ({ id: stage.id, organization_id: orgId, name: stage.name, position: stage.position, color: stage.color, is_won: stage.isWon, is_lost: stage.isLost })))).error, "Tahap");
  fail((await supabase.from("customers").insert(seed.customers.map((customer) => ({ id: customer.id, organization_id: orgId, name: customer.name, phone: customer.phone, email: customer.email, whatsapp_number: customer.whatsappNumber, owner_id: customer.ownerId, source: customer.source, stage: customer.stage, city: customer.city, notes: customer.notes, created_at: customer.createdAt, updated_at: customer.updatedAt })))).error, "Pelanggan");
  fail((await supabase.from("customer_tags").insert(seed.customers.flatMap((customer) => customer.tagIds.map((tagId) => ({ customer_id: customer.id, tag_id: tagId }))))).error, "Label pelanggan");
  fail((await supabase.from("deals").insert(seed.deals.map((deal) => ({ id: deal.id, organization_id: orgId, customer_id: deal.customerId, title: deal.title, value_idr: deal.valueIdr, stage_id: deal.stageId, owner_id: deal.ownerId, expected_close_date: deal.expectedCloseDate, notes: deal.notes, closed_at: deal.closedAt, created_at: deal.createdAt, updated_at: deal.updatedAt })))).error, "Deal");
  fail((await supabase.from("conversations").insert(seed.conversations.map((row) => ({ id: row.id, organization_id: orgId, customer_id: row.customerId, channel: row.channel, status: row.status, assignee_id: row.assigneeId, subject: row.subject, last_message_preview: row.lastMessagePreview, last_message_at: row.lastMessageAt, last_sender_type: row.lastSenderType, created_at: row.createdAt })))).error, "Percakapan");
  fail((await supabase.from("messages").insert(seed.messages.map((row) => ({ id: row.id, organization_id: orgId, conversation_id: row.conversationId, sender_type: row.senderType, sender_id: row.senderId, body: row.body, is_internal_note: row.isInternalNote, channel: row.channel, created_at: row.createdAt })))).error, "Pesan");
  fail((await supabase.from("tickets").insert(seed.tickets.map((row) => ({ id: row.id, organization_id: orgId, customer_id: row.customerId, title: row.title, description: row.description, status: row.status, priority: row.priority, assignee_id: row.assigneeId, created_at: row.createdAt, updated_at: row.updatedAt })))).error, "Tiket");
  fail((await supabase.from("follow_ups").insert(seed.followUps.map((row) => ({ id: row.id, organization_id: orgId, customer_id: row.customerId, deal_id: row.dealId, assignee_id: row.assigneeId, title: row.title, notes: row.notes, due_at: row.dueAt, completed_at: row.completedAt, created_at: row.createdAt })))).error, "Tindak lanjut");
  fail((await supabase.from("activities").insert(seed.activities.map((row) => ({ id: row.id, organization_id: orgId, customer_id: row.customerId, actor_id: row.actorId, type: row.type, title: row.title, body: row.body, created_at: row.createdAt })))).error, "Aktivitas");
  fail((await supabase.from("sales_goals").insert(seed.goals.map((row) => ({ id: row.id, organization_id: orgId, period_month: row.periodMonth, target_idr: row.targetIdr })))).error, "Target");
  console.log("Seed selesai. Masuk dengan rina@ladangsehat.id dan kata sandi demo sehat123.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
