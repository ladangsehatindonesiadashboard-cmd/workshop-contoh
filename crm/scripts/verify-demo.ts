import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { authenticateDemo, demoDbPath, registerDemoUser, resetDemoDb } from "../src/lib/demo/db";
import { demoRepository } from "../src/lib/demo/repository";

process.env.DEMO_DB_PATH = path.join(os.tmpdir(), `ladang-demo-${process.pid}.json`);

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function main() {
  await resetDemoDb();
  const admin = await authenticateDemo("rina@ladangsehat.id", "sehat123");
  const sales = await authenticateDemo("dimas@ladangsehat.id", "sehat123");
  const support = await authenticateDemo("farah@ladangsehat.id", "sehat123");
  assert(admin && sales && support, "Akun demo tidak bisa masuk.");
  assert(!(await authenticateDemo("rina@ladangsehat.id", "salah")), "Kata sandi salah tetap diterima.");

  const customers = await demoRepository.listCustomers(admin.organizationId, {});
  assert(customers.length >= 12, "Data pelanggan demo kurang.");
  const siti = customers.find((customer) => customer.name.startsWith("Siti"));
  assert(siti?.stage === "pembeli", "Siti seharusnya pembeli.");

  const dashboard = await demoRepository.dashboard(admin.organizationId);
  const deals = await demoRepository.listDeals(admin.organizationId, {});
  const openValue = deals.filter((deal) => !deal.isWon && !deal.isLost).reduce((sum, deal) => sum + deal.valueIdr, 0);
  assert(dashboard.stats.pipelineValue === openValue, "Nilai pipeline tidak sesuai.");
  assert(dashboard.stats.dueFollowUps >= 1, "Tidak ada tindak lanjut jatuh tempo.");
  assert(dashboard.stats.wonThisMonth > 0, "Tidak ada deal menang bulan ini.");

  const openDeal = deals.find((deal) => !deal.isWon && !deal.isLost);
  const stages = await demoRepository.listStages(admin.organizationId);
  const otherStage = stages.find((stage) => stage.id !== openDeal?.stageId);
  assert(openDeal && otherStage, "Deal uji tidak ditemukan.");
  let blocked = false;
  try {
    await demoRepository.moveDeal(support, openDeal.id, otherStage.id);
  } catch (error) {
    blocked = error instanceof Error && error.message.includes("dukungan");
  }
  assert(blocked, "Peran dukungan masih bisa memindahkan deal.");
  await demoRepository.moveDeal(sales, openDeal.id, otherStage.id);

  const threads = await demoRepository.listConversations(admin.organizationId, { q: "Budi" });
  assert(threads[0], "Percakapan Budi tidak ada.");
  const before = await demoRepository.getConversation(admin.organizationId, threads[0].id);
  assert(before?.messages.some((message) => message.isInternalNote), "Catatan internal tidak tersimpan.");
  await demoRepository.sendMessage(admin, threads[0].id, "Catatan uji tim.", "note");
  const after = await demoRepository.getConversation(admin.organizationId, threads[0].id);
  assert(after?.messages.some((message) => message.body === "Catatan uji tim." && message.channel === "in_app"), "Kirim catatan gagal.");

  const created = await demoRepository.createCustomer(admin, {
    name: "Pelanggan Uji", phone: "081200001111", email: "uji@contoh.id", whatsappNumber: "081200001111",
    ownerId: sales.id, source: "website", stage: "prospek", city: "Bogor", notes: "Catatan uji", tagIds: [], newTagName: "Uji Lapangan",
  });
  assert(created.tags.some((tag) => tag.name === "Uji Lapangan"), "Label baru tidak menempel.");

  const outsider = await registerDemoUser({ fullName: "Uji Isolasi", email: "isolasi@contoh.id", password: "sehat12345", organizationName: "Kebun Uji" });
  assert((await demoRepository.listCustomers(outsider.organizationId, {})).length === 0, "Organisasi baru melihat data orang lain.");
  assert((await demoRepository.getCustomer(outsider.organizationId, siti.id)) === null, "Profil bocor lintas organisasi.");
  assert((await demoRepository.listStages(outsider.organizationId)).length === 6, "Tahap bawaan tidak dibuat.");

  fs.rmSync(demoDbPath(), { force: true });
  console.log("Verifikasi mode demo berhasil.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
