import { jakartaMonthKey, jakartaOffset, jakartaParts } from "@/lib/format";
import type { Channel, ConversationStatus, SenderType } from "@/lib/types";
import type { DemoDB, DemoCustomer } from "@/lib/demo/types";

export function nid(n: number) {
  return `018f5a00-0000-7000-8000-${n.toString(16).padStart(12, "0")}`;
}

export const DEMO_IDS = { org: nid(1), rina: nid(2), dimas: nid(3), intan: nid(4), farah: nid(5) };
export const DEMO_PASSWORD = "sehat123";
export const DEMO_INVITE = "LADANGSEHAT";
export const DEMO_ACCOUNTS = [
  { id: DEMO_IDS.rina, email: "rina@ladangsehat.id", name: "Rina Kartika", role: "admin" as const },
  { id: DEMO_IDS.dimas, email: "dimas@ladangsehat.id", name: "Dimas Arya", role: "sales" as const },
  { id: DEMO_IDS.intan, email: "intan@ladangsehat.id", name: "Intan Permata", role: "sales" as const },
  { id: DEMO_IDS.farah, email: "farah@ladangsehat.id", name: "Farah Nabila", role: "support" as const },
];

export type SeedIds = { org: string; rina: string; dimas: string; intan: string; farah: string };

function dateOnly(now: Date, dayOffset: number) {
  const { year, month, day } = jakartaParts(now);
  const utc = new Date(Date.UTC(year, month - 1, day + dayOffset));
  return `${utc.getUTCFullYear()}-${String(utc.getUTCMonth() + 1).padStart(2, "0")}-${String(utc.getUTCDate()).padStart(2, "0")}`;
}

export function buildSeed(ids: SeedIds, now = new Date()): DemoDB {
  let seq = 1000;
  const nextId = () => nid(seq++);
  const at = (day: number, hour: number, minute = 0) => jakartaOffset(now, day, hour, minute);
  const tags = { grosir: nid(10), langganan: nid(11), jamu: nid(12), prioritas: nid(13), komunitas: nid(14) };
  const stages = { baru: nid(20), terhubung: nid(21), negosiasi: nid(22), bayar: nid(23), menang: nid(24), kalah: nid(25) };
  const c = { siti: nid(30), budi: nid(31), dewi: nid(32), agus: nid(33), maya: nid(34), rangga: nid(35), nurul: nid(36), hendra: nid(37), fitri: nid(38), andi: nid(39), linda: nid(40), yoga: nid(41) };
  const d = { sitiSayur: nid(50), budiBeras: nid(51), dewiJamu: nid(52), mayaBuah: nid(53), ranggaMadu: nid(54), hendraKantor: nid(55), andiKelapa: nid(56), lindaHampers: nid(57), fitriKomunitas: nid(58), yogaBeras: nid(59), sitiMadu: nid(60), agusKebun: nid(61) };

  const customer = (
    id: string,
    name: string,
    phone: string,
    email: string | null,
    city: string,
    ownerId: string,
    source: DemoCustomer["source"],
    stage: DemoCustomer["stage"],
    tagIds: string[],
    notes: string,
    day: number,
  ): DemoCustomer => ({
    id,
    organizationId: ids.org,
    name,
    phone,
    email,
    whatsappNumber: phone,
    ownerId,
    source,
    stage,
    city,
    notes,
    tagIds,
    createdAt: at(day, 9),
    updatedAt: at(Math.min(day + 2, 0), 15),
  });

  const db: DemoDB = {
    version: 1,
    organizations: [{ id: ids.org, name: "Ladang Sehat Indonesia", inviteCode: DEMO_INVITE, createdAt: at(-90, 8) }],
    users: [
      { id: ids.rina, organizationId: ids.org, fullName: "Rina Kartika", email: "rina@ladangsehat.id", role: "admin", password: DEMO_PASSWORD, createdAt: at(-90, 8) },
      { id: ids.dimas, organizationId: ids.org, fullName: "Dimas Arya", email: "dimas@ladangsehat.id", role: "sales", password: DEMO_PASSWORD, createdAt: at(-80, 9) },
      { id: ids.intan, organizationId: ids.org, fullName: "Intan Permata", email: "intan@ladangsehat.id", role: "sales", password: DEMO_PASSWORD, createdAt: at(-75, 9) },
      { id: ids.farah, organizationId: ids.org, fullName: "Farah Nabila", email: "farah@ladangsehat.id", role: "support", password: DEMO_PASSWORD, createdAt: at(-60, 10) },
    ],
    tags: [
      { id: tags.grosir, organizationId: ids.org, name: "Grosir", color: "#1B3A2F" },
      { id: tags.langganan, organizationId: ids.org, name: "Langganan", color: "#2F6F4E" },
      { id: tags.jamu, organizationId: ids.org, name: "Jamu", color: "#C45C22" },
      { id: tags.prioritas, organizationId: ids.org, name: "Prioritas", color: "#9F2D2D" },
      { id: tags.komunitas, organizationId: ids.org, name: "Komunitas", color: "#1D4E89" },
    ],
    customers: [
      customer(c.siti, "Siti Rahmawati", "081234561001", "siti.rahmawati@gmail.com", "Jakarta Selatan", ids.rina, "whatsapp", "pembeli", [tags.langganan, tags.prioritas], "Langganan sayur sejak Agustus.", -40),
      customer(c.budi, "Budi Santoso", "081322004411", "budi.santoso@tokoberas.id", "Bandung", ids.dimas, "instagram", "prospek", [tags.grosir], "Pemilik toko beras, minat pasokan organik.", -18),
      customer(c.dewi, "Dewi Lestari", "082177882200", "dewi.lestari@gmail.com", "Surabaya", ids.intan, "website", "prospek", [tags.jamu], "Mencari jamu harian untuk orang tua.", -12),
      customer(c.agus, "Agus Wijaya", "085211009933", null, "Yogyakarta", ids.dimas, "kunjungan", "pengunjung", [], "Datang saat tur kebun.", -9),
      customer(c.maya, "Maya Putri", "081290013344", "maya.putri@gmail.com", "Medan", ids.intan, "whatsapp", "pembeli", [tags.langganan], "Langganan buah keluarga.", -28),
      customer(c.rangga, "Rangga Pratama", "087844112255", "rangga@villaumalas.id", "Denpasar", ids.dimas, "referensi", "prospek", [tags.grosir, tags.prioritas], "Dapur villa, butuh madu hutan.", -7),
      customer(c.nurul, "Nurul Hidayah", "081355667788", null, "Semarang", ids.intan, "website", "pengunjung", [], "Mengisi formulir situs.", -3),
      customer(c.hendra, "Hendra Kusuma", "081266778899", "hendra.kusuma@gmail.com", "Bekasi", ids.rina, "whatsapp", "pembeli", [tags.langganan, tags.jamu], "Pesanan kantor mingguan.", -35),
      customer(c.fitri, "Fitri Handayani", "082233445566", "fitri.handayani@gmail.com", "Malang", ids.dimas, "komunitas", "prospek", [tags.komunitas], "Koordinator komunitas masak sehat.", -6),
      customer(c.andi, "Andi Firmansyah", "085322110099", "andi.firmansyah@gmail.com", "Makassar", ids.intan, "whatsapp", "prospek", [tags.grosir], "Minat minyak kelapa untuk kafe.", -4),
      customer(c.linda, "Linda Susanti", "081122334455", "linda.susanti@korpora.id", "Tangerang", ids.rina, "referensi", "pembeli", [tags.prioritas], "Hampers akhir tahun untuk klien.", -15),
      customer(c.yoga, "Yoga Permana", "089677880011", null, "Depok", ids.dimas, "instagram", "pengunjung", [], "Mau coba beras 5 kg.", -2),
    ],
    activities: [],
    conversations: [],
    messages: [],
    stages: [
      { id: stages.baru, organizationId: ids.org, name: "Baru", position: 0, color: "#8AA392", isWon: false, isLost: false },
      { id: stages.terhubung, organizationId: ids.org, name: "Terhubung", position: 1, color: "#3D7A8C", isWon: false, isLost: false },
      { id: stages.negosiasi, organizationId: ids.org, name: "Negosiasi", position: 2, color: "#C45C22", isWon: false, isLost: false },
      { id: stages.bayar, organizationId: ids.org, name: "Menunggu Pembayaran", position: 3, color: "#C4A35A", isWon: false, isLost: false },
      { id: stages.menang, organizationId: ids.org, name: "Menang", position: 4, color: "#2F6F4E", isWon: true, isLost: false },
      { id: stages.kalah, organizationId: ids.org, name: "Kalah", position: 5, color: "#8C6A6A", isWon: false, isLost: true },
    ],
    deals: [
      deal(d.sitiSayur, c.siti, "Langganan sayur mingguan", 2_400_000, stages.menang, ids.rina, dateOnly(now, -6), at(-20, 9), at(-6, 16)),
      deal(d.budiBeras, c.budi, "Grosir beras organik 200 kg", 8_500_000, stages.negosiasi, ids.dimas, dateOnly(now, 10), at(-8, 11), null),
      deal(d.dewiJamu, c.dewi, "Paket jamu keluarga", 750_000, stages.terhubung, ids.intan, dateOnly(now, 14), at(-5, 10), null),
      deal(d.mayaBuah, c.maya, "Langganan buah 3 bulan", 1_800_000, stages.bayar, ids.intan, dateOnly(now, 3), at(-11, 13), null),
      deal(d.ranggaMadu, c.rangga, "Madu hutan 40 botol", 6_800_000, stages.negosiasi, ids.dimas, dateOnly(now, 7), at(-4, 16), null),
      deal(d.hendraKantor, c.hendra, "Paket jamu dan madu kantor", 3_200_000, stages.menang, ids.rina, dateOnly(now, -2), at(-25, 10), at(-2, 14)),
      deal(d.andiKelapa, c.andi, "Minyak kelapa 50 liter", 4_250_000, stages.baru, ids.intan, dateOnly(now, 21), at(-3, 15), null),
      deal(d.lindaHampers, c.linda, "Hampers sehat klien", 5_600_000, stages.bayar, ids.rina, dateOnly(now, 4), at(-9, 11), null),
      deal(d.fitriKomunitas, c.fitri, "Pesanan komunitas 15 paket", 2_250_000, stages.terhubung, ids.dimas, dateOnly(now, 12), at(-5, 18), null),
      deal(d.yogaBeras, c.yoga, "Percobaan beras 5 kg", 185_000, stages.baru, ids.dimas, dateOnly(now, 20), at(-1, 20), null),
      deal(d.sitiMadu, c.siti, "Tambahan madu 12 botol", 1_920_000, stages.menang, ids.rina, dateOnly(now, -1), at(-4, 8), at(-1, 18)),
      deal(d.agusKebun, c.agus, "Kunjungan kebun dan paket", 450_000, stages.kalah, ids.dimas, dateOnly(now, -8), at(-9, 12), at(-8, 17)),
    ],
    tickets: [
      ticket(nid(70), c.hendra, "Paket jamu pecah saat sampai", "Dua botol kunyit retak.", "diproses", "tinggi", ids.farah, at(-1, 9)),
      ticket(nid(71), c.maya, "Jadwal kirim sayur terlewat", "Kiriman Kamis tidak datang.", "baru", "sedang", ids.farah, at(0, 7)),
      ticket(nid(72), c.siti, "Minta faktur pajak langganan", "Faktur November sudah dikirim.", "selesai", "rendah", ids.rina, at(-12, 10)),
      ticket(nid(73), c.linda, "Kartu ucapan hampers salah nama", "Tiga kartu tertulis salah.", "diproses", "sedang", ids.farah, at(-1, 14)),
      ticket(nid(74), c.andi, "Belum menerima nomor resi", "Sampel minyak kelapa belum ada resi.", "baru", "rendah", ids.farah, at(0, 11)),
    ],
    followUps: [
      follow(nid(80), c.budi, d.budiBeras, ids.dimas, "Hubungi Budi soal harga grosir", at(0, 10)),
      follow(nid(81), c.maya, d.mayaBuah, ids.intan, "Kirim invoice langganan buah", at(0, 15)),
      follow(nid(82), c.hendra, null, ids.farah, "Cek pengganti paket jamu yang pecah", at(-1, 11)),
      follow(nid(83), c.rangga, d.ranggaMadu, ids.dimas, "Kirim sampel madu ke Denpasar", at(1, 9)),
      follow(nid(84), c.fitri, d.fitriKomunitas, ids.dimas, "Jadwalkan uji masak komunitas", at(3, 9)),
      follow(nid(85), c.linda, d.lindaHampers, ids.rina, "Konfirmasi nama di kartu hampers", at(0, 11, 30)),
    ],
    goals: [{ id: nid(300), organizationId: ids.org, periodMonth: jakartaMonthKey(now), targetIdr: 25_000_000 }],
  };

  function deal(id: string, customerId: string, title: string, valueIdr: number, stageId: string, ownerId: string, expectedCloseDate: string, createdAt: string, closedAt: string | null) {
    return { id, organizationId: ids.org, customerId, title, valueIdr, stageId, ownerId, expectedCloseDate, notes: null, closedAt, createdAt, updatedAt: closedAt ?? createdAt };
  }
  function ticket(id: string, customerId: string, title: string, description: string, status: DemoDB["tickets"][number]["status"], priority: DemoDB["tickets"][number]["priority"], assigneeId: string, createdAt: string) {
    return { id, organizationId: ids.org, customerId, title, description, status, priority, assigneeId, createdAt, updatedAt: createdAt };
  }
  function follow(id: string, customerId: string, dealId: string | null, assigneeId: string, title: string, dueAt: string) {
    return { id, organizationId: ids.org, customerId, dealId, assigneeId, title, notes: null, dueAt, completedAt: null, createdAt: at(-1, 9) };
  }

  function thread(id: string, customerId: string, channel: Channel, status: ConversationStatus, assigneeId: string, subject: string, lines: { at: string; kind: "customer" | "agent" | "note"; body: string }[]) {
    const rows = lines.map((line) => {
      const note = line.kind === "note";
      const senderType: SenderType = line.kind === "customer" ? "customer" : "agent";
      return { id: nextId(), organizationId: ids.org, conversationId: id, senderType, senderId: senderType === "agent" ? assigneeId : null, body: line.body, isInternalNote: note, channel: note ? "in_app" as const : channel, createdAt: line.at };
    });
    const last = rows[rows.length - 1];
    db.conversations.push({
      id, organizationId: ids.org, customerId, channel, status, assigneeId, subject,
      lastMessagePreview: last.isInternalNote ? `Catatan: ${last.body.slice(0, 90)}` : last.body.slice(0, 120),
      lastMessageAt: last.createdAt, lastSenderType: last.senderType, createdAt: lines[0]?.at ?? at(-1, 9),
    });
    db.messages.push(...rows);
  }

  thread(nid(91), c.budi, "whatsapp", "menunggu", ids.dimas, "Harga grosir beras 200 kg", [
    { at: at(-8, 10), kind: "customer", body: "Selamat siang. Saya mau tanya beras organik 200 kg. Bisa harga grosir?" },
    { at: at(-8, 11), kind: "agent", body: "Siang, Pak Budi. Bisa. Saya buatkan penawaran campuran beras merah dan putih." },
    { at: at(-8, 11, 10), kind: "note", body: "Tawarkan 8% jika komitmen 3 bulan. Cek stok gudang Bandung dulu." },
    { at: at(-1, 15), kind: "customer", body: "Kalau ambil rutin tiap bulan, ada tambahan potongan?" },
  ]);
  thread(nid(90), c.siti, "whatsapp", "terbuka", ids.rina, "Langganan sayur dan madu", [
    { at: at(-6, 8), kind: "customer", body: "Pagi Kak Rina, sayur minggu ini boleh ditambah bayam? Madunya sekalian titip." },
    { at: at(-6, 8, 20), kind: "agent", body: "Pagi, Bu Siti. Siap, bayam ikut kiriman besok pagi." },
    { at: at(-1, 18), kind: "customer", body: "Sudah sampai. Madunya utuh. Terima kasih." },
  ]);
  thread(nid(93), c.hendra, "whatsapp", "terbuka", ids.farah, "Kemasan jamu rusak", [
    { at: at(-1, 8), kind: "customer", body: "Kak, dua botol jamu kunyit pecah. Kardusnya basah." },
    { at: at(-1, 9), kind: "agent", body: "Mohon maaf, Pak Hendra. Kami ganti di kiriman berikutnya." },
    { at: at(-1, 9, 20), kind: "note", body: "Prioritas tinggi. Siapkan 2 botol pengganti, jangan tunggu klaim kurir." },
  ]);
  thread(nid(94), c.rangga, "instagram", "terbuka", ids.dimas, "Madu hutan untuk villa", [
    { at: at(-4, 15), kind: "customer", body: "Saya Rangga dari dapur villa di Umalas. Butuh madu hutan sekitar 40 botol." },
    { at: at(-4, 16), kind: "agent", body: "Siang, Pak Rangga. Saya bisa kirim sampel dulu supaya chefnya coba." },
  ]);
  thread(nid(95), c.linda, "whatsapp", "menunggu", ids.rina, "Hampers klien akhir tahun", [
    { at: at(-9, 10), kind: "customer", body: "Kami butuh 30 hampers sehat. Kartu ucapannya menyusul." },
    { at: at(0, 8), kind: "note", body: "Tunggu daftar nama final sebelum cetak ulang." },
  ]);

  for (const row of db.customers) {
    db.activities.push({ id: nextId(), organizationId: ids.org, customerId: row.id, actorId: row.ownerId, type: "dibuat", title: "Pelanggan ditambahkan", body: row.notes, createdAt: row.createdAt });
  }
  db.activities.push(
    { id: nextId(), organizationId: ids.org, customerId: c.siti, actorId: ids.rina, type: "perubahan_tahap", title: "Tahap menjadi Pembeli", body: null, createdAt: at(-30, 9) },
    { id: nextId(), organizationId: ids.org, customerId: c.budi, actorId: ids.dimas, type: "deal", title: "Deal dibuat: Grosir beras organik 200 kg", body: null, createdAt: at(-8, 11) },
    { id: nextId(), organizationId: ids.org, customerId: c.hendra, actorId: ids.farah, type: "tiket", title: "Tiket dibuka: Paket jamu pecah saat sampai", body: null, createdAt: at(-1, 9) },
  );
  return db;
}
