# TASKS: Daftar Tugas Berurutan

Versi 1.0 · 17 Oktober 2026 · Pendamping: PRD.md, ARCHITECTURE.md, DESIGN.md, DECISIONS.md

## Cara Memakai (untuk agent dan untuk kamu)

Aturan kerja agent:
1. Kerjakan **satu tugas per sesi/percakapan**, berurutan sesuai nomor. Jangan loncat dan jangan menggabungkan tugas.
2. Sebelum mulai, baca: tugas ini, bagian terkait di ARCHITECTURE.md, dan DECISIONS.md. Jangan membaca seluruh repo bila tidak perlu.
3. Selesai bila semua poin **Selesai bila** terpenuhi. Jalankan `pnpm lint`, `pnpm typecheck`, `pnpm test` dan pastikan lulus.
4. Commit per tugas: `T{id}: ringkasan`.
5. Jangan menambah dependency di luar ARCHITECTURE.md bagian 2 tanpa alasan tertulis. Pin versi persis.
6. Jangan mengubah dokumen keputusan (DECISIONS.md, ARCHITECTURE.md). Bila ada konflik atau ambiguitas, berhenti dan tulis pertanyaan di akhir jawaban.
7. Jangan pernah mencatat nomor WA, plat, nama pemilik, atau isi pesan ke log. Jangan commit rahasia.
8. Jangan mengerjakan fitur di luar tugas (tanpa "sekalian").

Tanda: **[MANUAL]** = langkah yang dilakukan manusia (kamu) di dashboard layanan; agent menyiapkan instruksi saja.

---

## Fase 0: Persiapan

**T0.1 Inisialisasi monorepo**
- Buat `pnpm-workspace.yaml`, `package.json` akar, `tsconfig.base.json` (strict), folder `apps/web`, `apps/worker`, `packages/shared`, ESLint, Prettier, vitest, skrip akar `lint`, `typecheck`, `test` yang menjalankan `pnpm -r`.
- Selesai bila: `pnpm install` dan `pnpm -r typecheck` berhasil pada paket kosong.

**T0.2 AGENTS.md dan .env.example**
- Buat `AGENTS.md` di akar yang merangkum "Cara Memakai" di atas dan menunjuk ke kelima dokumen. Buat `.env.example` untuk `apps/web` dan `apps/worker` sesuai ARCHITECTURE.md bagian 4 (tanpa nilai). Pastikan `.gitignore` memuat `.env*` (kecuali `.env.example`).
- Selesai bila: file ada dan tidak ada rahasia di dalamnya.

**T0.3 [MANUAL] Siapkan Supabase**
- Buat project Supabase gratis. Biarkan opsi *Automatically expose new tables and functions* **tidak dicentang** (di project yang sudah ada: Integrations > Data API > Default privileges for new entities dimatikan; lihat DECISIONS X-15). Catat URL, anon key, service role key. Inisialisasi Supabase CLI di akar (`supabase init`), tautkan project.
- Agent: tulis instruksi langkah di `docs/setup-supabase.md`.
- Selesai bila: `supabase/config.toml` ada dan `supabase link` berhasil.

**T0.4 Scaffold aplikasi web**
- Di `apps/web`: Next.js App Router + TypeScript + Tailwind. Inisialisasi shadcn/ui. Pasang font Plus Jakarta Sans (bobot 400, 600, 700, 800) via `next/font`. Terapkan token warna, tipografi, radius, dan elevasi dari DESIGN.md bagian 2-4 di `globals.css` (hanya mode terang, `color-scheme: light`). Atur `<html lang="id">`. Tambah komponen shadcn dasar: button, input, label, card, badge, dialog, alert-dialog, dropdown-menu, alert, skeleton, separator, form, select, sonner.
- Selesai bila: `pnpm --filter web dev` menampilkan halaman beranda sederhana dengan font dan warna sesuai DESIGN.md.

## Fase 1: Pustaka Bersama (`packages/shared`)

Semua tugas fase ini memakai TDD: tulis tes, lalu implementasi.

**T1.1 `phone.ts`**
- `normalizePhone(input): string | null` sesuai ARCHITECTURE.md bagian 8. Tes: `0812-3456-7890`, `+62 812 3456 7890`, `62812...`, nomor terlalu pendek, huruf.
- Selesai bila: tes lulus.

**T1.2 `plate.ts`**
- `normalizePlate(input): string | null` dan `formatPlate("L1234AB") => "L 1234 AB"`. Tes: huruf kecil, spasi/tanda hubung, format tidak valid, plat 1 huruf dan 3 huruf akhir.
- Selesai bila: tes lulus.

**T1.3 `crypto.ts`**
- Implementasi `encrypt`, `decrypt`, `blindIndex` persis ARCHITECTURE.md bagian 7. Kunci dibaca dari env dengan validasi panjang 32 byte. Tes: round trip, AAD berbeda gagal, ciphertext dimodifikasi gagal, blind index deterministik dan berbeda per purpose.
- Selesai bila: tes lulus; tidak ada log plaintext.

**T1.4 `dates.ts`**
- `todayJakarta(now?: Date): string` (YYYY-MM-DD), `daysUntil(due, today): number`, `statusFor(days): 'aman'|'segera'|'mendesak'|'terlambat'`, `shiftDue(due, kind): string` (+1 tahun untuk `tax_1y`, +5 untuk `stnk_5y`, aman untuk 29 Feb). Tes termasuk pergantian hari di zona Jakarta (misalnya 23:30 UTC sudah hari berikutnya di WIB).
- Selesai bila: tes lulus.

**T1.5 `reminders.ts`**
- `computeDueReminders(vehicles, members, today)` sesuai ARCHITECTURE.md bagian 9.1 langkah 4. Murni (tanpa I/O). Tes: tepat H-30/H-7/H-1; catch-up toleransi 3 hari; tidak membuat bila `days < 0`; kendaraan nonaktif dilewati; dua jatuh tempo berbeda; idempotensi (hasil sama bila dipanggil dua kali).
- Selesai bila: tes lulus.

**T1.6 `commands.ts`**
- `parseCommand(text): ParsedCommand` sesuai tata bahasa ARCHITECTURE.md bagian 9.3 langkah 4 (verif, sudah/udah/done/selesai, tunda/nanti/besok, batal, status, stop/berhenti, mulai, bantuan/help/menu, dengan nomor opsional). Normalisasi: huruf kecil, buang tanda baca, rapikan spasi. Tes: variasi huruf, tanda baca, nomor di depan, teks tidak dikenal (`unknown`).
- Selesai bila: tes lulus.

**T1.7 `messages.ts`**
- Penyusun teks sesuai PRD bagian 8: `buildReminderMessage`, `buildReply(kind, vars)`, `buildReminderEmail(items, ctx)` yang menerima satu atau banyak item dan mengembalikan `{ subject, text }` (format di PRD bagian 8; `ctx.reason` = `wa_failed` atau `no_wa`; pengelompokan per garasi bila item lintas garasi; berlaku juga untuk `buildReminderMessage`). Tes snapshot untuk satu dan banyak item, dan format tanggal `dd MMM yyyy` locale `id`.
- Selesai bila: tes lulus.

**T1.8 `provider.ts` dan `types.ts`**
- Salin antarmuka dari ARCHITECTURE.md bagian 10 dan tipe domain (Vehicle, Reminder, dll). Ekspor dari `index.ts` semua modul yang aman untuk browser dan server, **tanpa** `crypto.ts`. Ekspor `crypto.ts` terpisah lewat `exports` subpath `@garage/shared/crypto` di `package.json` (DECISIONS X-17). Buat `apps/web/src/lib/crypto.ts` berisi `import 'server-only'` dan re-export dari subpath itu; pastikan `moduleResolution` mendukung `exports` dan `transpilePackages` Next mencakup `@garage/shared`.
- Selesai bila: paket dapat di-import dari `apps/web` dan `apps/worker`.

## Fase 2: Database

**T2.1 Migrasi 0001 inti**
- Salin SQL ARCHITECTURE.md bagian 5 (blok `0001_core.sql`) ke `supabase/migrations/0001_core.sql`.
- Selesai bila: `supabase db push` berhasil dan tabel terlihat.

**T2.2 Migrasi 0002 RLS, GRANT, dan fungsi**
- Buat `0002_rls.sql`: aktifkan RLS di semua tabel, fungsi `is_garage_member`, `is_garage_owner`, kebijakan sesuai tabel bagian 6, fungsi `create_garage`, `accept_invite`, `garage_members_view`, `transfer_ownership`, **serta semua GRANT dan REVOKE** persis seperti ARCHITECTURE.md bagian 6 (subbagian "Hak akses").
- Selesai bila: migrasi berhasil; pengguna A tidak dapat membaca garasi pengguna B; permintaan REST dengan anon key tanpa login ke tabel mana pun ditolak `permission denied`; pengguna login tidak dapat mengubah `wa_verified_at` di `profiles` lewat API (catat semua hasil uji di `docs/rls-check.md`).

**T2.3 Migrasi 0003 mesin pengingat**
- Salin blok `0003_engine.sql` (reminders, message_outbox, inbound_messages, baileys_auth, wa_identities, `claim_outbox`) beserta RLS aktif tanpa kebijakan dan GRANT hanya untuk `service_role` (ARCHITECTURE.md bagian 6).
- Selesai bila: migrasi berhasil.

**T2.4 Tipe dan client Supabase**
- Hasilkan tipe dengan `supabase gen types typescript` ke `packages/shared/src/database.types.ts`. Buat `apps/web/src/lib/supabase/{server,client,admin}.ts` dan helper `proxy.ts` (refresh sesi) sesuai `@supabase/ssr`.
- Selesai bila: typecheck lulus; `admin.ts` hanya diimpor dari kode server.

**T2.5 Migrasi 0004 rapikan hak sisa**
- Buat `0004_revoke_residual_grants.sql`: `revoke all on all tables in schema public from anon, authenticated;` lalu terbitkan ulang GRANT minimal untuk `authenticated` pada tabel inti persis seperti ARCHITECTURE.md bagian 6 (termasuk `update (display_name, email_reminders)` pada `profiles`). `service_role` tidak diubah. Jangan mengedit `0003`; bila `0003` sudah terlanjur diedit atau perubahan sudah diterapkan manual, jalankan `supabase migration list` dan `supabase db diff` untuk memastikan riwayat migrasi dan database sama.
- Selesai bila: query `information_schema.role_table_grants` untuk `anon` kosong dan untuk `authenticated` hanya berisi hak sesuai spec; query `information_schema.routine_privileges` tidak menampilkan `PUBLIC`/`anon` pada fungsi aplikasi; hasilnya dicatat di `docs/rls-check.md`.

## Fase 3: Autentikasi dan Onboarding

**T3.1 Proxy (pengganti middleware) dan proteksi rute**
- `src/proxy.ts` (ekspor fungsi `proxy`, konvensi Next.js 16; bukan `middleware.ts`; bila sudah terlanjur dibuat, ganti nama berkas dan fungsinya, atau jalankan `npx @next/codemod@canary middleware-to-proxy .`) menyegarkan sesi dan mengarahkan pengguna yang belum login dari rute `(app)` ke `/login`; rute `/login` dan `/register` mengarahkan pengguna yang sudah login ke `/garages`.
- Proxy hanya lapisan kenyamanan (redirect dan refresh sesi). Setiap server action dan route handler yang menyentuh data tetap memeriksa sesi sendiri (`supabase.auth.getUser()`) dan menolak bila tidak ada; jangan mengandalkan proxy untuk keamanan. Berlaku juga untuk tugas-tugas berikutnya.
- Selesai bila: akses tanpa login ke `/garages` ter-redirect dan peringatan "middleware deprecated" hilang dari build.

**T3.2 Halaman register dan login**
- `/register` (nama, email, password >= 8, centang persetujuan privasi; simpan `consents` kind `privacy_v1`) dan `/login` memakai server action + zod + react-hook-form, tampilan sesuai DESIGN.md bagian 6.4. Tombol logout di menu akun.
- Selesai bila: alur daftar, login, logout berjalan; galat tampil ramah.

**T3.3 Kerangka aplikasi**
- Layout `(app)` dengan header dan `QuickActionTray` (hanya mobile) sesuai DESIGN.md bagian 5.7 dan 6.1 (pemilih garasi sementara berupa placeholder). Halaman `/garages` kosong dengan `EmptyState`.
- Selesai bila: tampilan responsif di 360 px dan 1024 px.

**T3.4 Verifikasi WA (web)**
- `/verify-wa`: form nomor (normalisasi), server action membuat baris `wa_verifications` (kode 6 karakter tanpa `0 O 1 I`, 15 menit), menyimpan `nomor_wa_enc` dan `nomor_wa_hash`, menampilkan kode, tombol salin dan `wa.me/{NEXT_PUBLIC_WA_BOT_NUMBER}?text=VERIF%20{KODE}`; polling status tiap 3 detik. Karena `anon` dan `authenticated` tidak punya GRANT ke `wa_verifications` dan ke kolom nomor/verifikasi di `profiles`, server action memeriksa sesi pengguna lebih dulu, lalu menulis memakai client admin (`lib/supabase/admin.ts`).
- Selesai bila: kode terbuat, nomor tersimpan terenkripsi (cek di database), polling berhenti saat `wa_verified_at` terisi (diuji dengan update manual di SQL).

**T3.5 Pengaturan**
- `/settings`: ubah nama, ubah nomor (memicu verifikasi ulang dan mengosongkan `wa_verified_at`), toggle `email_reminders`, tampilkan status WA, `WaStatusBanner` di dasbor bila belum terverifikasi.
- Perubahan nama dan `email_reminders` memakai client pengguna; perubahan nomor memakai client admin setelah cek sesi (hak UPDATE pengguna hanya pada kolom `display_name` dan `email_reminders`).
- Selesai bila: perubahan tersimpan dan terlihat setelah muat ulang.

**T3.6 Token dan font halaman depan**
- Lengkapi token tambahan DESIGN.md bagian 2 dan 10.2: `--whatsapp`, `--whatsapp-graphic`, `--warning`, `--hero-*`, serta utilitas tipografi bernama sama dengan token (`headline-xl` sampai `label-sm`, termasuk varian mobile). Buat komponen dasar `PlateBadge`, `StatusBadge`, dan `WhatsAppTile` (versi statis) sesuai DESIGN.md bagian 5.
- Selesai bila: build berhasil; komponen dapat dirender dengan contoh data (plat, tiga status, pratinjau pesan); pasangan warna yang ditetapkan di DESIGN.md bagian 9 lolos pemeriksaan kontras.

**T3.7 Kerangka halaman depan, hero, dan mockup chat**
- Rute `/` sebagai server component: header lengket, tautan lewati-ke-konten, hero (salinan di PRD 6.11), komponen `ChatMockup` (DESIGN.md bagian 10.4). Pengguna yang login melihat "Buka garasi"; pengunjung melihat "Masuk" dan CTA dan penghitung kuota sesuai `signup_status()` (PRD 6.11; sebelum T4.6 selesai, pakai data contoh yang hanya aktif di development).
- Selesai bila: tampilan sesuai wireframe di 360 px dan 1280 px, hanya mode terang, tanpa pustaka tambahan.

**T3.8 Bagian isi halaman depan**
- Bagian masalah, cara kerja, kelebihan (bento delapan kartu), privasi, FAQ (`<details>`), CTA penutup, dan footer. Salinan **persis** seperti PRD 6.11, termasuk label "Segera hadir" dan batasan yang wajib disebut. Dilarang menambah klaim di luar PRD 6.11.
- Selesai bila: semua bagian tampil, urutan baca di mobile benar, dan tidak ada klaim yang dilarang.

**T3.9 Poles dan kualitas halaman depan**
- Komponen klien `Reveal` (IntersectionObserver, dimatikan saat `prefers-reduced-motion`, default terlihat bila JavaScript gagal), metadata (`title`, description, Open Graph), pemeriksaan kontras, navigasi keyboard, dan hover kartu bento.
- Selesai bila: Lighthouse mobile untuk performa dan aksesibilitas ≥ 90, tanpa pelanggaran kontras, dan halaman terbaca penuh dengan JavaScript dimatikan (catat hasil di `docs/landing-check.md`).

## Fase 4: Garasi dan Undangan

**T4.1 Buat dan daftar garasi**
- Server action memanggil `create_garage`. `/garages` menampilkan daftar garasi pengguna; bila hanya satu, redirect ke dasbornya. Pemilih garasi di header berfungsi.
- Selesai bila: pengguna dapat membuat garasi dan berpindah garasi.

**T4.2 Halaman anggota**
- `/garages/[id]/members` memakai `garage_members_view`. Tampilan sesuai DESIGN.md bagian 6.6; menu kelola hanya untuk Owner.
- Selesai bila: Member tidak melihat menu kelola.

**T4.3 Buat dan cabut undangan**
- Owner membuat token acak 32 byte (base64url), simpan **hash SHA-256** di `invites.token_hash` (kedaluwarsa 48 jam), tampilkan link penuh sekali saja di `CopyField`. Daftar undangan aktif dengan tombol cabut.
- Selesai bila: token mentah tidak tersimpan di database.

**T4.4 Terima undangan**
- `/invite/[token]`: hitung hash, panggil `accept_invite`. Belum login: arahkan ke `/register`/`/login` lalu kembali. Token kedaluwarsa/terpakai/dicabut: halaman galat yang ramah.
- Selesai bila: alur diuji dengan dua akun; link sekali pakai terbukti.

**T4.5 Keluar, keluarkan, transfer**
- Member dapat keluar. Owner dapat mengeluarkan anggota dan `transfer_ownership`. Owner tidak dapat keluar sebelum transfer. Semua lewat `AlertDialog`.
- Selesai bila: aturan peran terpenuhi dan diuji.

**T4.6 Pendaftaran terbuka dengan kuota 30 slot dan captcha**
- Migrasi `0007_signup_quota.sql` (ikuti pola REVOKE dan GRANT di ARCHITECTURE.md bagian 6):
  - Tabel `app_settings(key text primary key, value text not null)` berisi `max_users = '30'` dan `signup_open = 'true'`. RLS aktif tanpa kebijakan; GRANT hanya untuk `service_role`.
  - Fungsi `used_signup_slots() returns int` (security definer): jumlah baris `auth.users` dengan `email_confirmed_at` terisi, ditambah yang belum terverifikasi dan berumur kurang dari 24 jam.
  - Fungsi `signup_status() returns table(used int, max int, open boolean)` untuk halaman depan (execute hanya `service_role`).
  - Trigger `BEFORE INSERT` pada `auth.users` bernama `enforce_signup_quota`: ambil `pg_advisory_xact_lock`, lalu tolak dengan pesan `SIGNUP_QUOTA_REACHED` bila `used >= max_users` atau `signup_open = 'false'`. Ini penegakan utama: anon key bersifat publik, jadi pendaftaran langsung ke Supabase Auth pun harus terkena kuota.
- **[MANUAL]** Di dashboard Supabase Auth: aktifkan *Confirm email* dan CAPTCHA protection dengan Cloudflare Turnstile (secret key diisi di dashboard). Tambahkan `NEXT_PUBLIC_TURNSTILE_SITE_KEY` ke env web.
- Form `/register`: tampilkan widget Turnstile dan kirim token lewat `options.captchaToken`. Sebelum memanggil `signUp`, periksa `signup_status()`; bila penuh atau ditutup, tampilkan pesan ramah ("Kuota pengguna saat ini sudah penuh" atau "Pendaftaran ditutup sementara") tanpa memanggil `signUp`. Petakan galat `SIGNUP_QUOTA_REACHED` dari trigger ke pesan yang sama. Penerima link undangan yang kuotanya penuh melihat pesan yang sama.
- Halaman depan: sambungkan `signup_status()` (client admin, cache 60 detik) ke CTA dan penghitung kuota sesuai PRD 6.11 dan DESIGN.md bagian 10.3.
- Housekeeping cron (T6.2) menghapus akun belum terverifikasi lebih dari 24 jam lewat `auth.admin.deleteUser`.
- Selesai bila: dengan `max_users` diatur kecil (misalnya 2), pendaftaran ke-3 ditolak lewat UI **dan** lewat panggilan API Supabase langsung; tanpa token captcha pendaftaran ditolak; akun belum terverifikasi berumur lebih dari 24 jam tidak lagi menghabiskan slot; penghitung di halaman depan akurat. Bila trigger pada `auth.users` ternyata tidak diizinkan di project Supabase ini, berhenti dan tulis pertanyaan.

## Fase 5: Kendaraan

**T5.1 Form tambah kendaraan**
- `/garages/[id]/vehicles/new`: jenis, label, plat (masker input satu kolom `B 1234 XYZ`, normalisasi, validasi; DESIGN.md bagian 5.5), nama pemilik opsional, jatuh tempo pajak tahunan (wajib), STNK 5 tahunan (opsional). Server action mengenkripsi `plat`, `owner_name` dengan AAD kolom, menyimpan `plat_hash`; plat ganda dalam satu garasi ditolak dengan pesan ramah. Peringatan bila tanggal sudah lewat.
- Selesai bila: data di database terenkripsi; plat ganda ditolak.

**T5.2 Daftar kendaraan di dasbor**
- Dasbor menampilkan `VehicleCard` (dengan `PlateBadge` dan garis aksen kiri untuk Mendesak/Terlambat) terurut jatuh tempo terdekat, `StatusBadge` sesuai `statusFor`, `AttentionSummary`, tata letak dua panel di desktop (daftar kendaraan; jadwal pengingat dan ringkasan anggota di kanan; DESIGN.md bagian 6.2), `EmptyState` bila kosong, `Skeleton` saat memuat (DESIGN.md bagian 6.2). Dekripsi di server.
- Selesai bila: tampilan sesuai wireframe; urutan benar.

**T5.3 Detail dan ubah kendaraan**
- Halaman detail (DESIGN.md bagian 6.3) dengan `DueRow`, riwayat `tax_events`, dan form ubah. Mengubah tanggal jatuh tempo dicatat sebagai `tax_events` bersumber `web`.
- Selesai bila: perubahan tersimpan dan tampil di riwayat.

**T5.4 Tandai sudah dibayar (web)**
- Tombol per `DueRow` menerapkan `shiftDue` (aturan PRD 6.6 termasuk geser pajak tahunan bila tanggal STNK 5 tahunan sama), mencatat `tax_events`, dengan konfirmasi.
- Selesai bila: tanggal bergeser benar; riwayat tercatat.

**T5.5 Nonaktifkan dan hapus**
- Nonaktifkan (semua anggota), hapus (hanya Owner, `AlertDialog`). Diuji bahwa Member tidak bisa menghapus (UI dan RLS).
- Selesai bila: semua kondisi benar.

## Fase 6: Mesin Pengingat

**T6.1 Pembangkit pengingat**
- `apps/web/src/lib/engine/generate-reminders.ts` mengikuti ARCHITECTURE.md bagian 9.1 langkah 3-7 memakai `computeDueReminders`, client admin, enkripsi payload, `dedupe_key`. Untuk baris WhatsApp, siapkan juga `payload.email` (subjek + teks, `reason: 'wa_failed'`) agar fallback di worker tidak perlu membangun ulang.
- Selesai bila: dijalankan dua kali pada data uji menghasilkan baris yang sama (idempoten).

**T6.2 Endpoint cron**
- `POST /api/cron/daily` dengan autentikasi `CRON_SECRET` (bandingkan konstan waktu), memanggil pembangkit dan housekeeping (langkah 8), mengembalikan JSON.
- Selesai bila: tanpa token 401; dengan token berhasil; panggilan ulang tidak menambah baris.

**T6.3 Skrip seed dan uji manual**
- `scripts/seed-dev.ts` membuat garasi, anggota terverifikasi, dan kendaraan dengan jatuh tempo +30, +7, +1, +4 hari. Tulis cara menjalankan di `docs/dev.md`.
- Selesai bila: setelah memanggil cron, baris `message_outbox` muncul sesuai harapan (satu per penerima).

## Fase 7: Worker

**T7.1 Scaffold worker**
- `apps/worker`: `config.ts` (validasi env dengan zod), `logger.ts` (pino, redaksi field sensitif), `health.ts` (server `node:http` dengan `GET /health` sesuai ARCHITECTURE.md bagian 13), `index.ts`.
- Selesai bila: `pnpm --filter worker dev` berjalan dan `/health` merespons 503 (WA belum terhubung).

**T7.2 Auth state Baileys di Supabase**
- `wa/auth-state.ts` sesuai ARCHITECTURE.md bagian 11 (`BufferJSON`, debounce, upsert batch). Tes unit dengan client Supabase palsu.
- Selesai bila: tes lulus.

**T7.3 Manajer koneksi**
- `wa/connection.ts`: membuat socket Baileys memakai auth state di atas, QR ke log, opsi pairing code, rekoneksi dengan backoff, status koneksi ke `/health`, perlakuan khusus `loggedOut`.
- Selesai bila: **[MANUAL]** login dengan nomor bot berhasil, restart worker tidak meminta QR lagi.

**T7.4 `BaileysProvider` dan pembatas laju**
- `wa/provider.ts` mengimplementasikan `NotificationProvider`; `wa/rate-limiter.ts` (jeda acak 30-60 detik, kuota harian, indikator mengetik 1-3 detik). Tes unit pembatas dengan jam palsu.
- Selesai bila: tes lulus; jeda antar pesan terbukti dalam rentang.

**T7.5 `EmailProvider`**
- `email/provider.ts` memakai nodemailer + Brevo SMTP. Gagal tidak boleh membocorkan kredensial ke log.
- Selesai bila: **[MANUAL]** email uji sampai ke kotak masuk.

**T7.6 Konsumen outbox**
- `outbox/consumer.ts` sesuai ARCHITECTURE.md bagian 9.2 (claim, kirim, retry, fallback email, pemulihan `sending`).
- Selesai bila: dengan data seed, pesan WA terkirim berjarak 30-60 detik; mematikan koneksi memicu retry lalu email fallback.

**T7.7 Alert admin**
- `alerts.ts` sesuai bagian 13 (koneksi terputus > 5 menit, `loggedOut`, outbox `dead`), maksimal 1 email per jenis per jam.
- Selesai bila: simulasi kondisi memicu email.

**T7.8 Penanganan pesan masuk dan verifikasi**
- `inbound/handler.ts` (langkah 1-5 bagian 9.3) dan `inbound/verify.ts` (langkah 9).
- Selesai bila: **[MANUAL]** mengirim `VERIF KODE` dari nomor benar memverifikasi; dari nomor lain ditolak; pesan grup diabaikan.

**T7.9 Perintah balasan**
- `inbound/commands.ts` untuk sudah, tunda, batal, status, stop, mulai, bantuan (langkah 6-8). Tes unit untuk logika (dengan Supabase palsu): geser jatuh tempo, ambigu, tanpa konteks, BATAL setelah 10 menit ditolak.
- Selesai bila: tes lulus; uji manual end-to-end dengan seed.

**T7.10 Spike identitas LID**
- Log bentuk JID pengirim dari pesan nyata (tanpa nomor lengkap). Bila `@lid`, implementasikan pemetaan `wa_identities` saat verifikasi dan pakai pada resolusi pengirim. Dokumentasikan temuan di `docs/wa-identity.md`.
- Selesai bila: pesan balasan dari akun terverifikasi selalu berhasil dicocokkan.

## Fase 8: Pengerasan

**T8.1 Pembatasan laju aplikasi**
- Batasi percobaan login dan pembuatan kode verifikasi (misalnya 5 kode per jam per pengguna) dan pembuatan undangan.
- Selesai bila: tes menunjukkan batas bekerja.

**T8.2 Privasi dan hapus akun**
- Halaman `/privacy` (bahasa sederhana: data apa, mengapa, siapa yang melihat, cara menghapus). Fitur hapus akun di `/settings` (ketik "HAPUS"; Owner harus transfer/hapus garasi dulu).
- Selesai bila: data pribadi hilang dari semua tabel setelah hapus akun.

**T8.3 Keadaan UI**
- Pastikan semua halaman punya keadaan memuat, kosong, galat, tidak berwenang sesuai DESIGN.md bagian 7.
- Selesai bila: daftar periksa di `docs/ui-states.md` terisi.

**T8.4 Halaman status admin**
- `/admin/status` (hanya `ADMIN_EMAIL`): jumlah outbox per status, pesan tertua yang menunggu, pesan terkirim hari ini, status koneksi WA dari worker.
- Selesai bila: akses pengguna lain ditolak.

## Fase 9: Deploy dan Uji Coba

**T9.1 [MANUAL] Deploy web ke Vercel**
- Agent: instruksi di `docs/deploy-web.md` (root `apps/web`, daftar env). Selesai bila: situs berjalan dan dapat login.

**T9.2 Dockerfile dan deploy worker**
- Dockerfile multi-stage di `apps/worker`; **[MANUAL]** deploy ke Koyeb/Render, isi env, cek `/health`.
- Selesai bila: worker online dan WA terhubung di produksi.

**T9.3 [MANUAL] cron-job.org**
- Dua job sesuai ARCHITECTURE.md bagian 15. Selesai bila: cron memberi respons sukses dan health check mengirim notifikasi saat dimatikan.

**T9.4 [MANUAL] SMTP Brevo di Supabase Auth**
- Selesai bila: email verifikasi dan reset password sampai.

**T9.5 [MANUAL] Uji coba keluarga**
- 5-10 anggota: daftar, verifikasi, undang, tambah kendaraan; satu jatuh tempo uji diatur H-1 untuk memeriksa pengingat dan balasan `SUDAH`.
- Selesai bila: seluruh kriteria penerimaan PRD bagian 9 terpenuhi.

**T9.6 Revisi desain Navy & Kuning (DESIGN.md versi 3.0)** (selesai 9 Des 2026)
- Token baru di `globals.css`, header navy, dasbor (kartu fokus, strip kendaraan, daftar jatuh tempo berkelompok), halaman depan sesuai DESIGN.md bagian 10, varian tombol `accent`; testimoni, harga, dan klaim fiktif dihapus dari halaman depan.
- Selesai bila: `pnpm lint`, `pnpm typecheck`, `pnpm test` lulus dan tampilan desktop serta mobile diperiksa. Panel "Aktivitas keluarga" ditunda (DECISIONS Q-08).

---

## Fase 10 (v1.1): Servis Berkala dan OCR STNK

Mulai hanya setelah Fase 9 stabil minimal 2 minggu.

**T10.1 Migrasi servis**: tabel `service_items` (vehicle_id, name, interval_months, last_done, next_due) dan `service_logs`, RLS seperti `vehicles`.
**T10.2 UI servis**: tambah/ubah item servis di halaman kendaraan, tombol "Tandai sudah servis".
**T10.3 Pengingat servis**: perluas `computeDueReminders` dengan jenis `service` (offset H-14 dan H-1) dan template pesan; tes unit.

*T10.1-T10.3 dikerjakan bersamaan (Des 2026), lihat DECISIONS X-21:* migrasi `0011_service_reminders.sql` (`service_items`, `service_logs`, `reminders.service_item_id`, fungsi `mark_service_done` dan `undo_service_done`), `computeServiceReminders` dan saran bawaan di `packages/shared`, pembangkit pengingat web, SUDAH/BATAL servis di worker, serta bagian "Servis rutin" di web. **[MANUAL]** Jalankan migrasi 0011 di Supabase.
**T10.4 Endpoint OCR**: route handler server yang menerima gambar (maks 4 MB, dikompres di klien), memanggil Cloud Vision, batas 5 scan per pengguna per hari, tidak menyimpan gambar. **[MANUAL]** Pasang batas kuota API dan budget alert di konsol Google.
**T10.5 Parser STNK**: fungsi murni `parseStnk(ocrText)` di shared dengan tes dari beberapa contoh teks (data uji tanpa data asli).
**T10.6 UI unggah dan konfirmasi**: form konfirmasi selalu tampil, field confidence < 85% disorot, persetujuan sebelum unggah.
