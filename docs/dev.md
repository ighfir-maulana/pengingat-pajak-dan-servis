# Panduan Development

## Prasyarat

- `apps/web/.env.local` terisi (lihat `apps/web/.env.example`), termasuk
  `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ENC_KEY_V1`,
  `ENC_KEY_CURRENT`, `HMAC_KEY`, `APP_URL`, dan `CRON_SECRET`.
- Migrasi Supabase sudah di-push (`supabase db push --linked`).

## Seed data uji

Dari akar repo:

```bash
pnpm seed
```

Skrip `scripts/seed-dev.ts` membuat (idempoten):

- Dua akun terverifikasi WA (nomor disimulasikan) di garasi **"Garasi Seed"**:
  - Owner: `seed.owner@example.com` / `Seed12345!`
  - Member: `seed.member@example.com` / `Seed12345!`
- Empat kendaraan dengan jatuh tempo pajak tahunan **+30, +7, +1, +4 hari**
  dari hari ini (zona Asia/Jakarta).

Pengguna dan garasi dipakai ulang bila sudah ada; kendaraan di-upsert
berdasarkan plat (tetap sama di setiap run, hanya tanggalnya diperbarui).
Jangan jalankan seed di produksi.

## Memanggil cron harian secara manual

1. Jalankan web: `pnpm --filter web dev` (atau gunakan `APP_URL` yang sudah
   dideploy).
2. Kirim POST dengan token dari `CRON_SECRET`:

```bash
curl -X POST "$APP_URL/api/cron/daily" \
  -H "Authorization: Bearer $CRON_SECRET"
```

PowerShell:

```powershell
Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/cron/daily" `
  -Headers @{ Authorization = "Bearer $env:CRON_SECRET" }
```

Balasan yang benar: `{"ok":true,"created":N}`. Tanpa token atau token salah:
HTTP 401.

### Hasil yang diharapkan setelah seed

- `reminders`: 4 baris per penerima (offset H-30, H-7, H-1; kendaraan +4 hari
  masuk jendela catch-up H-7).
- `message_outbox`: **satu baris per penerima** (2 baris — Owner dan Member,
  kanal WhatsApp karena keduanya tersimulasi terverifikasi), masing-masing
  `items` berisi 4 pengingat bernomor 1–4.
- Panggilan kedua pada hari yang sama menambah **0** baris (`created: 0`).

Periksa di SQL:

```sql
select channel, status, dedupe_key from message_outbox order by channel;
select user_id, offset_days, due_date, status from reminders order by offset_days;
```

## Worker dan outbox (dev)

```bash
pnpm --filter worker dev
```

- `/health` 503 sampai WhatsApp terhubung, lalu 200.
- Konsumen mengklaim `message_outbox` tiap ~10 dtk; pesan WhatsApp dijeda
  **30–60 dtk** dan dibatasi `DAILY_SEND_CAP` per hari.
- Setelah **3 kegagalan** WhatsApp, baris `failed` dibuatkan baris **email
  fallback** (dikirim lewat SMTP). Kegagalan email berulang menjadi `dead`.
- **Alert email** ke `ADMIN_EMAIL` untuk: koneksi putus > 5 menit, sesi
  `loggedOut`, dan pesan `dead`; maksimal **1 email per jenis per jam**.
- `/admin/status` hanya bisa dibuka dengan login memakai email `ADMIN_EMAIL`.
  Halaman membaca `WORKER_HEALTH_URL` (default `http://localhost:8080/health`)
  untuk status koneksi; isi variabel itu dengan URL worker di produksi.
- Data seed memakai kontak dummy; untuk uji kirim nyata gunakan nomor/email
  yang benar-benar bisa kamu akses.

## Housekeeping

Cron yang sama menghapus otomatis:

- `message_outbox` berstatus `sent`/`failed`/`dead` lebih dari 30 hari,
- `inbound_messages` lebih dari 30 hari,
- `wa_verifications` yang kedaluwarsa lebih dari 1 hari,
- kunci `baileys_auth` selain `creds` yang tidak diperbarui lebih dari 30 hari,
- akun `auth.users` yang belum terverifikasi email lebih dari 24 jam.

## Pendaftaran terbuka, kuota, dan captcha

- Kuota dan status pendaftaran ada di tabel `app_settings` (`max_users`,
  `signup_open`) dan ditegakkan trigger `enforce_signup_quota` pada
  `auth.users`. Ubah lewat SQL service role, misalnya:
  `update app_settings set value = 'false' where key = 'signup_open';`
- **[MANUAL]** Di dashboard Supabase Auth: aktifkan **Confirm email** dan
  **CAPTCHA protection** dengan Cloudflare Turnstile (secret key di dashboard).
  Tambahkan **site key** Turnstile ke env web `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
- Akun belum terverifikasi lebih dari 24 jam tidak dihitung sebagai slot dan
  dihapus oleh housekeeping cron.


## Catatan

- Jangan mencatat nomor WA, plat, nama pemilik, atau isi pesan ke log.
- Data seed hanya untuk database development.
