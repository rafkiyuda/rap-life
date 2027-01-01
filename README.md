# rap-life

Tracker pribadi buat semua hal sehari-hari dalam satu app: **bulking** (timbang badan, jadwal makan, latihan), **skincare** (rutinitas pagi/malam, rak produk), dan **budget** (catat pemasukan/pengeluaran, budget per kategori). Didesain mobile-first, monokrom, dan bisa di-install kayak app di Android dan Mac.

## Stack

| Bagian | Pilihan | Kenapa |
| --- | --- | --- |
| Framework | Next.js 16 (App Router) + TypeScript | Server Components + Server Actions, jadi hampir nggak perlu bikin API sendiri. Deploy ke Vercel tinggal import repo. |
| Database & login | Supabase (Postgres + Auth) | Login pakai magic link / kode 6 digit ke email, data dikunci pakai row level security. |
| Styling | Tailwind CSS v4 | Cepet buat ngulik tampilan. |
| Install | Web app manifest (PWA) | "Install app" dari Chrome di Android dan Mac, tanpa app store. |

## Setup

### 1. Bikin project Supabase

1. Buat project baru di [supabase.com](https://supabase.com).
2. Buka **SQL Editor**, tempel isi [`supabase/migrations/20261230000000_init.sql`](supabase/migrations/20261230000000_init.sql), terus **Run**. Ini bikin semua tabel, RLS, dan fungsi `seed_defaults()`.
   Lalu jalanin juga [`supabase/migrations/20261231000000_schedule.sql`](supabase/migrations/20261231000000_schedule.sql) buat jadwal berjam (latihan, timbang) yang muncul di kalender, dan [`supabase/migrations/20261231010000_competitions.sql`](supabase/migrations/20261231010000_competitions.sql) buat lomba, tahapannya, dan meeting/acara lain. Data lombanya sendiri nggak ada di repo (repo ini public), jadi diisi lewat halaman Lomba atau SQL terpisah.
   (Kalau pakai Supabase CLI: `supabase link` lalu `supabase db push`.)
3. **Authentication → URL Configuration**
   - Site URL: `http://localhost:3000` (ganti ke URL Vercel nanti)
   - Redirect URLs: tambahin `http://localhost:3000/**` dan nanti `https://<domain-vercel-kamu>/**`
4. **Email template nggak perlu diubah.** Email bawaan Supabase cuma berisi link login, dan itu udah cukup: klik link-nya, kamu langsung masuk. Buka link-nya di browser yang sama dengan yang dipakai buat minta link.
   Kalau nanti pasang custom SMTP dan mau login pakai kode 6 digit juga (enak buat app yang di-install di HP), tambahin `{{ .Token }}` di template **Magic link**, misal `Kode login kamu: {{ .Token }}`. Halaman login udah punya kotak kodenya.
5. Setelah kamu login pertama kali, matiin pendaftaran user baru di **Authentication → Sign In / Providers → Allow new users to sign up**. App ini cuma buat kamu.

### 2. Jalanin di laptop

```bash
cp .env.example .env.local   # isi URL dan publishable key dari Supabase (Project Settings → API)
npm install
npm run dev
```

Buka http://localhost:3000, masukin email, klik link atau ketik kodenya. Pas pertama masuk, app otomatis ngisi data awal (lihat di bawah).

### Login pakai PIN (opsional)

Biar di HP nggak perlu buka email: isi `ALLOWED_EMAIL`, `APP_PIN` (minimal 6 angka), dan `SUPABASE_SERVICE_ROLE_KEY` di environment variables Vercel, jalanin migration `20261231050000_login_pin.sql`, terus redeploy. Halaman login bakal minta PIN, dan sesinya disimpan di cookie sampai 400 hari. Salah PIN 5x dalam 15 menit bikin login PIN dikunci sementara. Link email tetap ada sebagai cadangan.

Isi `ALLOWED_EMAIL` di `.env.local` kalau mau cuma email kamu yang bisa minta link login.

### Menu English (opsional)

Jalanin migration `20270102000000_english.sql`. Isinya 21 pelajaran grammar buat ngomong (dari present simple sampai jawab pertanyaan juri), tabel catatan latihan, dan kolom target belajar di `settings`. Halaman **English** nunjukin pelajaran malam ini (15 menit pola grammar plus latihan bikin kalimat sendiri, lalu 15 menit ngobrol sama Claude), 3-5 kosakata kerja & lomba per pelajaran (migration `20270102010000_english_words.sql`), review mingguan tiap Minggu, form catat latihan, streak, dan riwayat.

### 3. Deploy ke Vercel

1. Import repo ini di Vercel.
2. Tambahin environment variables yang sama kayak `.env.local`.
3. Tambahin `https://<domain-vercel-kamu>/auth/callback` ke Redirect URLs di Supabase, dan ganti Site URL-nya.

### 4. Install di HP dan Mac

- **Android (Chrome):** buka web-nya → menu ⋮ → **Install app** / **Add to Home screen**.
- **Mac (Chrome):** ikon install di address bar, atau menu ⋮ → **Cast, save, and share → Install page as app**.

### 5. Pengingat lewat notifikasi HP (opsional)

Kalau makan, skincare, latihan, timbang, atau to-do yang punya jam belum dicentang setelah lewat jamnya, HP kamu dapet notifikasi dari rap-life. Jedanya default 30 menit, bisa diubah di halaman **Atur → Pengingat** (0-240 menit). Tiap jadwal cuma diingetin sekali, dan yang udah lewat lebih dari 3 jam dari waktu ingetnya dilewatin. Latihan diingetin setelah jam selesainya. Semuanya gratis: Web Push bawaan Chrome, plus pg_cron dan pg_net di Supabase.

Setup sekali:

1. Bikin kunci VAPID di laptop: `npx web-push generate-vapid-keys`.
2. Di Vercel → Environment Variables, tambahin:
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` = Public Key
   - `VAPID_PRIVATE_KEY` = Private Key
   - `CRON_SECRET` = teks acak panjang (misal dari `openssl rand -hex 32`)
   - `SUPABASE_SERVICE_ROLE_KEY` (udah ada kalau login PIN nyala)

   Terus redeploy.
3. Jalanin migration `20270102020000_reminders.sql` di Supabase SQL Editor.
4. Masih di SQL Editor, simpan alamat app dan secret-nya di Vault (ganti isinya):
   ```sql
   select vault.create_secret('https://<domain-vercel-kamu>/api/reminders', 'rap_life_reminder_url');
   select vault.create_secret('<CRON_SECRET yang sama>', 'rap_life_cron_secret');
   ```
5. Di HP: buka rap-life dari ikon yang udah di-install, masuk ke **Atur → Pengingat**, klik **Nyalain notifikasi di HP ini**, pilih **Izinkan**, terus klik **Kirim tes**.

Cek jalan atau nggak: `select * from cron.job_run_details order by start_time desc limit 5;` dan `select * from net._http_response order by created desc limit 5;` (status 200 = aman).

Batasan: notifikasi bisa telat beberapa menit karena dicek tiap 5 menit. Kalau mode hemat baterai Android lagi ketat atau Chrome dibatasi di latar belakang, notifikasinya bisa nyampe telat atau pas HP dibuka.

## Data awal

Fungsi `seed_defaults()` jalan sekali waktu kamu pertama login, dan ngisi:

- **Jadwal makan:** Sarapan + susu 09.00, Camilan 11.30, Makan siang 13.00, Camilan sore 16.30, Makan malam 20.00, Susu sebelum tidur 23.59
- **Latihan di rumah (Sen/Rab/Sab):** pemanasan, push up 3×8-12, squat 3×12-15, lunges 3×10 per kaki, dips kursi 3×8-12, glute bridge 3×12-15, plank 3×30-45 detik, pendinginan
- **Skincare starter:** pagi (cuci muka, moisturizer, sunscreen), malam (cuci muka, moisturizer). Tinggal diubah di halaman Skincare.
- **Kategori budget:** gaji, pemasukan lain, makan harian, bulking (Rp2,1 jt/bulan, Januari 2027 Rp400 rb), gym, transport, tagihan, pulsa & internet, langganan, lomba, skincare, les bahasa Inggris, hiburan, bulanan ortu (Rp500 rb), lain-lain

Repo ini public, jadi angka pribadi (berat badan, tinggi, target, gaji) **sengaja nggak ditaruh di kode**. Isi sendiri di halaman **Atur** setelah login; datanya cuma ada di database Supabase kamu.

## Ikon hewan

Delapan ikon hewan abu-abu ada di `public/mascots/` dan dipakai di tiap halaman lewat komponen `Mascot`. Mau ganti gambar? Timpa file dengan nama yang sama (PNG latar transparan, ±256px). Kalau file-nya hilang, yang tampil lingkaran abu-abu bergaris putus-putus.

| File | Dipakai di |
| --- | --- |
| `cat.png` | judul Hari ini, halaman login |
| `bunny.png` | Bulking, kartu pemasukan, checklist makan |
| `bear.png` | latihan, kartu pengeluaran |
| `hamster.png` | Budget, jadwal makan |
| `panda.png` | Skincare, kartu sisa uang |
| `penguin.png` | Atur, kartu progres hari ini |
| `owl.png` | grafik berat badan, riwayat transaksi |
| `fox.png` | budget per kategori, atur langkah skincare |

## Struktur

```
app/
  (app)/            halaman yang butuh login
    page.tsx        Hari ini: semua checklist + ringkasan
    bulking/        berat badan, grafik, makan, latihan
    skincare/       rutinitas pagi/malam, rak produk
    kalender/       ringkasan sebulan: makan, latihan, skincare, timbang, pengeluaran, lomba
    lomba/          tahapan lomba, tanda bentrok, meeting & acara lain
    budget/         transaksi, budget per kategori, ganti bulan
    pengaturan/     data pribadi, jadwal makan, gerakan, kategori
  actions.ts        semua Server Actions (insert/update/delete)
  login/            login magic link + kode 6 digit
  auth/callback/    tukar kode login jadi sesi
components/         CheckItem, Progress, WeightChart, Mascot, dll
lib/
  data.ts           query Supabase per modul
  date.ts           tanggal "hari ini" pakai zona Asia/Jakarta
  supabase/         client server + refresh sesi buat proxy.ts
supabase/migrations skema SQL
```

## Ngisi data dari luar app (SQL Editor atau Claude)

Semua data ada di tabel biasa, jadi bisa diisi langsung lewat SQL. Kalau nulis pakai SQL Editor atau koneksi admin (bukan dari app), `auth.uid()` kosong, jadi isi `user_id` sendiri:

```sql
-- id kamu
select id from auth.users where email = 'email-kamu@contoh.com';

-- timbang badan
insert into weight_logs (user_id, logged_on, weight_kg) values ('<user-id>', '2027-01-03', 54.6);

-- centang jadwal makan hari ini
insert into meal_checks (user_id, slot_id, checked_on)
select user_id, id, '2027-01-03' from meal_slots where name = 'Camilan';

-- catat pengeluaran
insert into transactions (user_id, category_id, amount, occurred_on, note)
select user_id, id, 25000, '2027-01-03', 'telur' from budget_categories where name = 'Bulking';
```

Tabel checklist (`meal_checks`, `workout_logs`, `skincare_checks`) cuma boleh satu baris per item per hari, jadi insert yang sama dua kali bakal ditolak.

## Nambah modul baru

1. Bikin tabel di migration baru (`supabase/migrations/<timestamp>_nama.sql`) dengan kolom `user_id uuid not null default auth.uid()` dan policy `owner only` kayak tabel lain.
2. Tambah query di `lib/data.ts` dan action di `app/actions.ts`.
3. Bikin halaman di `app/(app)/<modul>/page.tsx` dan tambah item di `components/BottomNav.tsx`.
