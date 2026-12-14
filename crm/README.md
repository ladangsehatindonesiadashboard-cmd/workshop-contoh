# Ladang Sehat CRM

CRM percakapan untuk tim Ladang Sehat Indonesia. Pelanggan, kotak masuk, pipeline, tiket, dan tindak lanjut tinggal di satu profil. Antarmuka berbahasa Indonesia. Tanggal memakai zona Asia/Jakarta.

Aplikasi ini terpisah dari dashboard manajemen di `dashboard-lsi/`. Dashboard itu tetap seperti semula.

Kanal WhatsApp, Instagram, dan email sudah ada di data (`messages.channel`), tetapi pesan **belum dikirim** ke penyedia eksternal.

## Variabel lingkungan

Salin `crm/.env.example` menjadi `crm/.env.local`.

| Variabel | Wajib untuk produksi | Keterangan |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Ya | URL proyek Supabase, dari Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Ya | Kunci anon / publishable. Aman untuk browser karena RLS membatasi data |
| `SUPABASE_SERVICE_ROLE_KEY` | Hanya untuk `npm run seed` | Tidak dibaca saat pengguna masuk. Jangan pakai awalan `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_DEMO_MODE` | Tidak | `true` memaksa data lokal meski URL Supabase sudah diisi |

Jika URL atau anon key kosong atau masih berisi `your-project` / `your-anon`, aplikasi memakai mode demo.

## Menjalankan secara lokal tanpa Supabase

Perlu Node.js 22. Dari folder `crm/`:

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Akun demo, kata sandi `sehat123`:

| Nama | Email | Peran |
| --- | --- | --- |
| Rina Kartika | rina@ladangsehat.id | Admin |
| Dimas Arya | dimas@ladangsehat.id | Penjualan |
| Intan Permata | intan@ladangsehat.id | Penjualan |
| Farah Nabila | farah@ladangsehat.id | Dukungan |

Data tersimpan di `crm/data/demo-db.json` (tidak di-commit). Admin dapat mengatur ulang dari Pengaturan, atau hapus berkas itu lalu muat ulang.

```bash
npm run verify
```

memeriksa masuk, isolasi organisasi, pipeline, dan catatan internal.

## Menyiapkan Supabase

1. Buat proyek di [supabase.com](https://supabase.com). Proyek CRM sebaiknya terpisah dari proyek dashboard manajemen, karena skemanya berbeda.
2. Buka **SQL Editor**, tempel seluruh isi `crm/supabase/migrations/20261214090000_init.sql`, lalu jalankan.
3. Migrasi itu membuat tabel, pemicu saat pengguna mendaftar, dan row level security. Setiap pengguna hanya melihat baris organisasinya. Dukungan tidak dapat menulis deal. Hanya admin yang mengubah organisasi, peran, tahap, dan target.
4. Di **Authentication → Providers → Email**, untuk percobaan lokal nonaktifkan **Confirm email** supaya akun bisa langsung masuk. Untuk produksi, hidupkan konfirmasi dan siapkan SMTP.
5. Isi `.env.local` dengan URL dan anon key. Jalankan ulang `npm run dev`. Mode demo mati begitu nilai itu bukan contoh.
6. Daftar dari **Buat ruang kerja**. Orang pertama menjadi admin dan mendapat kode undangan. Rekan bergabung lewat **Gabung tim** sebagai Penjualan atau Dukungan.

### Data contoh di Supabase

Setelah migrasi berhasil dan `SUPABASE_SERVICE_ROLE_KEY` terisi:

```bash
npm run seed
```

Skrip membuat empat pengguna demo di organisasi Ladang Sehat Indonesia, lalu mengisi pelanggan, percakapan, deal, tiket, dan tindak lanjut. Menjalankan ulang mengganti data bisnis organisasi itu. Ganti kata sandi demo sebelum produksi.

## Peran

- **Admin** mengatur organisasi, undangan, peran, tahap pipeline, dan target. Dapat menghapus pelanggan dan tiket.
- **Penjualan** mengelola pelanggan, percakapan, deal, tiket, dan tindak lanjut.
- **Dukungan** mengelola pelanggan, percakapan, tiket, dan tindak lanjut. Pipeline hanya dibaca.

## Deploy ke Vercel

1. Impor repositori ini di Vercel.
2. Set **Root Directory** ke `crm`. Framework terdeteksi sebagai Next.js. Jangan mengubah proyek Vercel dashboard statis yang sudah mengarah ke `dashboard-lsi/`.
3. Isi environment variable produksi:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. `SUPABASE_SERVICE_ROLE_KEY` tidak perlu ada di Vercel kecuali Anda menjalankan seed dari sana. Jangan mengeksposnya ke browser.
5. Deploy. Jalankan migrasi SQL di Supabase sebelum pengguna mendaftar.
6. Daftar admin pertama dari domain produksi.

Mode demo tidak cocok untuk Vercel karena sistem berkas di sana tidak menyimpan data antar permintaan. Produksi harus memakai Supabase.

## Yang ada di V1

- Masuk email dan kata sandi, peran Admin / Penjualan / Dukungan.
- Dasbor: jumlah pelanggan dan prospek, nilai pipeline, tindak lanjut jatuh tempo, progres target.
- Pelanggan: Pengunjung → Prospek → Pembeli, label, pemilik, sumber, linimasa.
- Kotak masuk bersama, catatan internal, dan pencatatan pesan pelanggan.
- Pipeline papan dan tabel. Tahap bisa diubah admin.
- Tiket: Baru, Diproses, Selesai.
- Tindak lanjut pada pelanggan atau deal.
- Pencarian dan filter dasar.

## Yang ditunda

- WhatsApp Business API dan pengiriman pesan sungguhan.
- Kanal Instagram dan email yang benar-benar terkirim.
- Lampiran, notifikasi email, dan ekspor laporan.
- Satu orang di lebih dari satu organisasi.
