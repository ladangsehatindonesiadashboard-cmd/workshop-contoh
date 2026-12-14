import fs from "node:fs";
import path from "node:path";
import { randomInviteCode } from "@/lib/code";
import { DEFAULT_GOAL_IDR, DEFAULT_STAGES, DEFAULT_TAGS } from "@/lib/defaults";
import { jakartaMonthKey } from "@/lib/format";
import { buildSeed, DEMO_IDS } from "@/lib/demo/seed";
import type { DemoDB, DemoUser } from "@/lib/demo/types";
import type { Role, SessionUser } from "@/lib/types";

export function demoDbPath() {
  if (process.env.VERCEL) return "/tmp/ladang-sehat-demo.json";
  const name = process.env.DEMO_DB_PATH ? path.basename(process.env.DEMO_DB_PATH) : "demo-db.json";
  return path.join(process.cwd(), "data", name);
}

let queue: Promise<unknown> = Promise.resolve();

function withLock<T>(fn: () => T): Promise<T> {
  const run = queue.then(() => fn());
  queue = run.then(() => undefined, () => undefined);
  return run;
}

function write(db: DemoDB) {
  const file = demoDbPath();
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(/* turbopackIgnore: true */ tmp, JSON.stringify(db));
    fs.renameSync(/* turbopackIgnore: true */ tmp, file);
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
    if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
      throw new Error("Mode demo membutuhkan folder yang bisa ditulis. Jalankan secara lokal, atau sambungkan Supabase.");
    }
    throw error;
  }
}

function read(): DemoDB {
  const file = demoDbPath();
  if (!fs.existsSync(/* turbopackIgnore: true */ file)) {
    const seeded = buildSeed(DEMO_IDS);
    write(seeded);
    return seeded;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(/* turbopackIgnore: true */ file, "utf8")) as DemoDB;
    if (parsed.version !== 1) {
      const seeded = buildSeed(DEMO_IDS);
      write(seeded);
      return seeded;
    }
    return parsed;
  } catch {
    throw new Error("Berkas data demo rusak. Hapus data/demo-db.json lalu muat ulang halaman.");
  }
}

export function readDemoDb() {
  return withLock(() => read());
}
export function updateDemoDb<T>(mutator: (db: DemoDB) => T) {
  return withLock(() => {
    const db = read();
    const result = mutator(db);
    write(db);
    return result;
  });
}
export function resetDemoDb() {
  return withLock(() => write(buildSeed(DEMO_IDS)));
}

function toSession(user: DemoUser, organizationName: string): SessionUser {
  return { id: user.id, organizationId: user.organizationId, fullName: user.fullName, email: user.email, role: user.role, createdAt: user.createdAt, organizationName };
}

export async function findDemoUser(id: string): Promise<SessionUser | null> {
  const db = await readDemoDb();
  const user = db.users.find((row) => row.id === id);
  const org = db.organizations.find((row) => row.id === user?.organizationId);
  return user && org ? toSession(user, org.name) : null;
}

export async function authenticateDemo(email: string, password: string): Promise<SessionUser | null> {
  const db = await readDemoDb();
  const user = db.users.find((row) => row.email.toLowerCase() === email.trim().toLowerCase());
  const org = db.organizations.find((row) => row.id === user?.organizationId);
  if (!user || user.password !== password || !org) return null;
  return toSession(user, org.name);
}

function applyDefaults(db: DemoDB, orgId: string) {
  DEFAULT_STAGES.forEach((stage, index) => {
    db.stages.push({ id: crypto.randomUUID(), organizationId: orgId, name: stage.name, position: index, color: stage.color, isWon: stage.isWon, isLost: stage.isLost });
  });
  for (const tag of DEFAULT_TAGS) db.tags.push({ id: crypto.randomUUID(), organizationId: orgId, name: tag.name, color: tag.color });
  db.goals.push({ id: crypto.randomUUID(), organizationId: orgId, periodMonth: jakartaMonthKey(), targetIdr: DEFAULT_GOAL_IDR });
}

export async function registerDemoUser(input: { fullName: string; email: string; password: string; organizationName?: string; inviteCode?: string; role?: "sales" | "support" }) {
  return updateDemoDb((db) => {
    const email = input.email.trim().toLowerCase();
    if (db.users.some((user) => user.email.toLowerCase() === email)) throw new Error("Email sudah terdaftar.");
    const now = new Date().toISOString();
    let orgId: string;
    let role: Role;
    if (input.inviteCode?.trim()) {
      const org = db.organizations.find((row) => row.inviteCode.toUpperCase() === input.inviteCode!.trim().toUpperCase());
      if (!org) throw new Error("Kode undangan tidak valid.");
      orgId = org.id;
      role = input.role === "support" ? "support" : "sales";
    } else {
      const name = input.organizationName?.trim() ?? "";
      if (name.length < 2) throw new Error("Nama organisasi wajib diisi.");
      orgId = crypto.randomUUID();
      let code = randomInviteCode();
      while (db.organizations.some((row) => row.inviteCode === code)) code = randomInviteCode();
      db.organizations.push({ id: orgId, name, inviteCode: code, createdAt: now });
      applyDefaults(db, orgId);
      role = "admin";
    }
    const user: DemoUser = { id: crypto.randomUUID(), organizationId: orgId, fullName: input.fullName.trim(), email, role, password: input.password, createdAt: now };
    db.users.push(user);
    const org = db.organizations.find((row) => row.id === orgId);
    if (!org) throw new Error("Organisasi tidak ditemukan.");
    return toSession(user, org.name);
  });
}
