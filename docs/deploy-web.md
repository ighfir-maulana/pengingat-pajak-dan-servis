# Deploy Web ke Vercel (T9.1)

Panduan langkah demi langkah. Langkah di dashboard Vercel dilakukan oleh pemilik
proyek; verifikasi dilakukan setelah deploy.

## 1. Prasyarat

- Repo sudah di-push ke GitHub/GitLab/Bitbucket (Vercel mengimpor dari Git).
- Migrasi Supabase sudah di-push (`supabase db push --linked`) — lihat
  `docs/setup-supabase.md` bagian 6-8.
- Semua nilai env web sudah disiapkan (lihat bagian 3).

## 2. Import project di Vercel

1. Buka <https://vercel.com> → **Add New → Project**.
2. Pilih repo ini. Vercel otomatis mendeteksi monorepo.
3. Pada **Configure Project**:
   - **Framework Preset**: Next.js (otomatis).
   - **Root Directory**: `apps/web` (klik **Edit** → pilih `apps/web`).
   - **Build Command**: biarkan default (`next build`) — Vercel menjalankan dari root
     directory yang dipilih, dan `pnpm install` dijalankan di akar monorepo secara
     otomatis oleh Vercel untuk workspace.
   - **Output Directory**: biarkan default (`.next`).
   - **Install Command**: biarkan default (`pnpm install`).
4. Jangan klik Deploy dulu; isi Environment Variables (bagian 3) terlebih dahulu.

## 3. Environment Variables (wajib, Production)

Isi di **Settings → Environment Variables**. Nilai diambil dari `.env.local` Anda
(yang sudah berisi kunci produksi/dev). Daftar lengkap sesuai `apps/web/.env.example`:

| Variabel | Contoh / sumber |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://hzaabcvwcjknucvwvjhc.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key (Project Settings → API) |
| `SUPABASE_SERVICE_ROLE_KEY` | service role key (RAHASIA) |
| `ENC_KEY_V1` | base64 32 byte (sama dengan dev) |
| `ENC_KEY_CURRENT` | `v1` |
| `HMAC_KEY` | base64 32 byte (sama dengan dev) |
| `CRON_SECRET` | token kuat (sama dengan yang dipakai cron-job.org nanti) |
| `APP_URL` | URL produksi Vercel (mis. `https://garasikita.vercel.app`) |
| `NEXT_PUBLIC_WA_BOT_NUMBER` | nomor bot WA, format `62...` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | site key Cloudflare Turnstile (opsional, kosongkan bila captcha belum aktif) |
| `WORKER_HEALTH_URL` | URL health worker (opsional sampai worker deploy; default `http://localhost:8080/health`) |
| `ADMIN_EMAIL` | email admin (akses `/admin/status`) |

> `NEXT_PUBLIC_*` diekspos ke browser — aman untuk anon key, Turnstile site key, URL,
> dan nomor bot. Jangan pernah menambahkan `SUPABASE_SERVICE_ROLE_KEY`, `ENC_KEY_*`,
> `HMAC_KEY`, atau `CRON_SECRET` dengan prefix `NEXT_PUBLIC_`.

Terapkan ke **Production** (dan Preview bila perlu). Klik **Save**.

## 4. Konfigurasi Supabase untuk produksi

Di dashboard Supabase (**Authentication → URL Configuration**):
- **Site URL**: URL produksi Vercel (`https://garasikita.vercel.app`).
- **Redirect URLs**: tambahkan `https://garasikita.vercel.app/**` (dan `/auth/callback`
  bila dipakai).

Di **Authentication → Providers → Email**:
- Aktifkan **Confirm email** (disarankan).

Di **Authentication → CAPTCHA**: aktifkan dan isi secret key Turnstile (server side);
site key-nya dipakai di `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.

Di **Project Settings → API**: pastikan *Default privileges for new entities* (Data API)
tetap **OFF** (keputusan X-15). Jalankan Security Advisor dan cek badge eksposur
Data API di Table Editor.

## 5. Deploy

1. Klik **Deploy** di Vercel (atau push ke branch utama untuk auto-deploy).
2. Tunggu build selesai. Cek log bila gagal.
3. Setelah sukses, buka URL produksi.

## 6. Verifikasi

- `GET {APP_URL}/api/health` mengembalikan `{"ok":true}` (HTTP 200).
- Halaman `/` tampil dengan benar.
- Login dengan akun uji (`seed.owner@example.com` / `Seed12345!` bila seed dijalankan
  di dev; di produksi buat akun baru).
- Register → konfirmasi email → login → verifikasi WA (bila `NEXT_PUBLIC_WA_BOT_NUMBER`
  diisi).
- Cron manual: `POST {APP_URL}/api/cron/daily` dengan header
  `Authorization: Bearer {CRON_SECRET}` mengembalikan JSON sukses.
- Tidak ada secret yang bocor ke browser (cek Network tab: tidak ada
  `service_role`/`ENC_KEY`/`CRON_SECRET`).

## 7. Preview deployments

Setiap PR membuat preview deployment. Pastikan env `NEXT_PUBLIC_*` juga tersedia di
Preview (Vercel → Environment Variables → centang Preview).

## 8. Status progres saat ini (per 1 Nov 2026)

Sudah selesai:
- Kode web: lint/typecheck/test/build hijau.
- Migrasi `0001`–`0009` sudah di-push ke remote Supabase (`hzaabcvwcjknucvwvjhc`).
- P3 audit selesai (8 commit).
- Redesign visual landing + dasbor + halaman app (aksen emerald).
- `docs/deploy-web.md` (file ini) dan `docs/dev.md` tersedia.

Belum:
- `apps/worker/Dockerfile` (T9.2) — buat sebelum deploy worker.
- Langkah manual: Supabase Confirm email + CAPTCHA, Turnstile site key, deploy
  web/worker, cron-job.org, SMTP Brevo, uji coba keluarga (T9.3–T9.5).

## 9. Troubleshooting

- **Build gagal "Cannot find module @garage/shared"**: pastikan Root Directory =
  `apps/web` dan Install Command default (workspace). Jangan ubah ke `npm install`.
- **Middleware/proxy error**: cek `NEXT_PUBLIC_SUPABASE_URL` dan anon key terisi.
- **Login gagal**: cek `SUPABASE_SERVICE_ROLE_KEY` dan kunci enkripsi (`ENC_KEY_V1`,
  `HMAC_KEY`) terisi dan cocok dengan dev.
- **Cron manual 401**: `CRON_SECRET` di Vercel harus sama dengan yang dikirim
  di header `Authorization: Bearer ...`.
- **Captcha tidak muncul**: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` kosong atau domain
  belum ditambahkan di dashboard Cloudflare Turnstile.
- **Worker health tidak terbaca di `/admin/status`**: cek `WORKER_HEALTH_URL` dan
  akses jaringan dari Vercel ke worker (isi setelah worker deploy).
- **`/api/health` 500**: kemungkinan env wajib kosong; cek log Vercel.

Setelah web berjalan, lanjut ke T9.2 (Dockerfile & deploy worker) dan T9.3 (cron-job.org).
