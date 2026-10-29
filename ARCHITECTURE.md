# ARCHITECTURE: Pengingat Pajak & Servis Kendaraan

Versi 1.0 · 17 Oktober 2026 · Pendamping: PRD.md, DESIGN.md, TASKS.md, DECISIONS.md

> Untuk AI agent: ikuti dokumen ini secara harfiah. Jangan mengganti library, nama tabel, atau format enkripsi tanpa perubahan di DECISIONS.md. Pin versi persis saat `pnpm add` (tanpa `^`).

## 1. Gambaran Sistem

```
                +-------------------+
 Browser  <---> |  apps/web         |  Next.js (Vercel)
                |  UI + server      |  - server actions, route handlers
                |  actions          |  - POST /api/cron/daily
                +----+---------+----+
                     |         ^
        (user JWT,   |         | Bearer CRON_SECRET
         RLS)        v         |
                +---------+   +----------------+
                | Supabase|   | cron-job.org   |  08:00 WIB harian
                | Postgres|   | (+ ping /health|  tiap 5 menit)
                | + Auth  |   +----------------+
                +----+----+
                     ^  (service role)
                     |
                +----+--------------+      +-----------------+
                |  apps/worker      | ---> | WhatsApp (Baileys)
                |  Node.js, selalu  | ---> | Email (Brevo SMTP)
                |  hidup (free tier)|      +-----------------+
                +-------------------+
```

Prinsip:
1. Web tidak pernah mengirim pesan. Web hanya menulis ke tabel `message_outbox`.
2. Worker adalah satu-satunya pengirim pesan dan penerima balasan WA.
3. Semua logika murni (normalisasi, tanggal, parser, enkripsi, penyusun pesan) ada di `packages/shared` dan wajib punya unit test.
4. Data sensitif terenkripsi di kolom; dekripsi hanya di server (web server actions/route handlers dan worker), tidak pernah di browser.

## 2. Stack

| Lapisan | Pilihan |
|---|---|
| Monorepo | pnpm workspaces (tanpa Turborepo) |
| Bahasa | TypeScript `strict: true` di semua paket |
| Web | Next.js (App Router), React, server actions |
| UI | Tailwind CSS, shadcn/ui, lucide-react, sonner (toast) |
| Form dan validasi | react-hook-form, zod |
| Tanggal | date-fns, date-fns-tz (locale `id`) |
| Database dan Auth | Supabase (PostgreSQL, RLS, Auth email/password), Supabase CLI untuk migrasi |
| Client Supabase | `@supabase/supabase-js`, `@supabase/ssr` |
| Worker | Node.js LTS, `@whiskeysockets/baileys`, pino, nodemailer, tsx (dev), tsc (build) |
| Test | vitest (shared dan worker) |
| Lint/format | ESLint, Prettier |
| Host web | Vercel (Hobby) |
| Host worker | Free tier cloud (Koyeb/Render) via Dockerfile; cadangan perangkat sendiri atau VPS murah |
| Cron | cron-job.org |
| Email | Brevo SMTP (fallback pesan dan SMTP kustom Supabase Auth) |
| OCR (v1.1) | Google Cloud Vision API |

## 3. Struktur Repositori

```
/
├─ AGENTS.md                  # aturan agent (lihat TASKS T0.2)
├─ PRD.md  ARCHITECTURE.md  DESIGN.md  TASKS.md  DECISIONS.md
├─ package.json  pnpm-workspace.yaml  tsconfig.base.json
├─ supabase/
│  ├─ config.toml
│  └─ migrations/             # 0001_core.sql, 0002_rls.sql, 0003_engine.sql
├─ packages/shared/
│  └─ src/
│     ├─ phone.ts  plate.ts  crypto.ts  dates.ts  reminders.ts
│     ├─ commands.ts  messages.ts  provider.ts  types.ts  index.ts
│     └─ *.test.ts
├─ apps/web/
│  └─ src/
│     ├─ app/                 # rute sesuai PRD bagian 5
│     │  ├─ (auth)/login  (auth)/register
│     │  ├─ (app)/verify-wa  (app)/garages/...  (app)/settings
│     │  ├─ invite/[token]  privacy  admin/status
│     │  └─ api/cron/daily/route.ts  api/health/route.ts
│     ├─ components/          # ui/ (shadcn) dan komponen domain
│     ├─ lib/
│     │  ├─ supabase/ (server.ts, client.ts, admin.ts, proxy.ts)
│     │  ├─ actions/ (garages.ts, vehicles.ts, invites.ts, profile.ts)
│     │  └─ engine/ (generate-reminders.ts, housekeeping.ts)
│     └─ proxy.ts              # Next.js 16 (pengganti middleware.ts), ekspor fungsi `proxy`
└─ apps/worker/
   ├─ Dockerfile
   └─ src/
      ├─ index.ts  config.ts  logger.ts  health.ts
      ├─ wa/ (connection.ts, auth-state.ts, provider.ts, rate-limiter.ts)
      ├─ email/provider.ts
      ├─ outbox/consumer.ts
      ├─ inbound/ (handler.ts, verify.ts, commands.ts)
      └─ alerts.ts
```

## 4. Variabel Lingkungan

| Variabel | Web | Worker | Keterangan |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_URL` | ya | ya | URL project |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ya | - | Kunci publik |
| `SUPABASE_SERVICE_ROLE_KEY` | ya (server saja) | ya | Jangan pernah diekspos ke browser |
| `ENC_KEY_V1` | ya | ya | Base64 dari 32 byte acak (kunci enkripsi) |
| `ENC_KEY_CURRENT` | ya | ya | Contoh `v1` |
| `HMAC_KEY` | ya | ya | Base64 dari 32 byte acak (blind index) |
| `CRON_SECRET` | ya | - | Token untuk `/api/cron/daily` |
| `APP_URL` | ya | ya | URL web publik |
| `NEXT_PUBLIC_WA_BOT_NUMBER` | ya | - | Nomor bot (format `62...`) |
| `ADMIN_EMAIL` | ya | ya | Penerima alert, juga akses `/admin/status` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | ya | - | Kunci situs Cloudflare Turnstile (secret key diisi di dashboard Supabase Auth, bukan di env) |
| `SMTP_HOST` `SMTP_PORT` `SMTP_USER` `SMTP_PASS` `EMAIL_FROM` | - | ya | Brevo SMTP |
| `PORT` | - | ya | Port `/health` |
| `SEND_DELAY_MIN_SEC` `SEND_DELAY_MAX_SEC` | - | ya | Default 30 dan 60 |
| `DAILY_SEND_CAP` | - | ya | Default 100 pesan WA per hari |

Buat `.env.example` per aplikasi tanpa nilai rahasia. Jangan pernah commit `.env*` asli.

## 5. Skema Database (migrasi 0001 dan 0003)

```sql
-- 0001_core.sql
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  nomor_wa_enc text,
  nomor_wa_hash text unique,
  wa_verified_at timestamptz,
  wa_opt_out boolean not null default false,
  email_reminders boolean not null default true,
  timezone text not null default 'Asia/Jakarta',
  created_at timestamptz not null default now()
);

create table wa_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  code text not null,
  expires_at timestamptz not null,
  used_at timestamptz
);
create unique index wa_verifications_active_code on wa_verifications(code) where used_at is null;

create table garages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  owner_id uuid not null references profiles(id),
  created_at timestamptz not null default now()
);

create table garage_members (
  garage_id uuid not null references garages(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role text not null check (role in ('owner','member')),
  joined_at timestamptz not null default now(),
  primary key (garage_id, user_id)
);

create table invites (
  id uuid primary key default gen_random_uuid(),
  garage_id uuid not null references garages(id) on delete cascade,
  token_hash text not null unique,
  created_by uuid not null references profiles(id),
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references profiles(id),
  revoked_at timestamptz
);

create table vehicles (
  id uuid primary key default gen_random_uuid(),
  garage_id uuid not null references garages(id) on delete cascade,
  kind text not null check (kind in ('motor','mobil')),
  label text not null check (char_length(label) between 1 and 40),
  plat_enc text not null,
  plat_hash text not null,
  owner_name_enc text,
  tax_1y_due date not null,
  stnk_5y_due date,
  active boolean not null default true,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (garage_id, plat_hash)
);

create table tax_events (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references vehicles(id) on delete cascade,
  kind text not null check (kind in ('tax_1y','stnk_5y')),
  old_due date not null,
  new_due date not null,
  source text not null check (source in ('web','wa')),
  actor_user_id uuid references profiles(id),
  created_at timestamptz not null default now(),
  undone_at timestamptz
);

create table consents (
  user_id uuid not null references profiles(id) on delete cascade,
  kind text not null,
  accepted_at timestamptz not null default now(),
  primary key (user_id, kind)
);

-- trigger: buat profil saat user baru mendaftar
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function handle_new_user();
```

```sql
-- 0003_engine.sql
create table reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id) on delete cascade,
  kind text not null check (kind in ('tax_1y','stnk_5y','service')),
  offset_days int not null,
  due_date date not null,
  status text not null default 'pending'
    check (status in ('pending','queued','sent','done','snoozed','cancelled')),
  snoozed_until date,
  created_at timestamptz not null default now(),
  unique (user_id, vehicle_id, kind, offset_days, due_date)
);

create table message_outbox (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references profiles(id) on delete cascade,
  channel text not null check (channel in ('whatsapp','email')),
  kind text not null check (kind in ('reminder','system')),
  payload_enc text not null,            -- JSON terenkripsi: {text, subject?, items:[{n, reminder_id}], email?:{subject, text}}
  status text not null default 'pending'
    check (status in ('pending','sending','sent','failed','dead')),
  attempt int not null default 0,
  next_attempt_at timestamptz not null default now(),
  dedupe_key text not null unique,
  wa_message_id text,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index outbox_pick on message_outbox (status, channel, next_attempt_at);

create table inbound_messages (
  id uuid primary key default gen_random_uuid(),
  wa_message_id text not null unique,
  sender_hash text not null,
  text_enc text,
  quoted_wa_message_id text,
  result text,
  received_at timestamptz not null default now()
);

create table baileys_auth (
  id text primary key,                  -- 'creds' atau '{type}:{keyId}'
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table wa_identities (            -- pemetaan LID ke nomor (lihat bagian 12)
  jid text primary key,
  phone_hash text not null,
  updated_at timestamptz not null default now()
);

-- ambil satu baris outbox dengan aman (dipanggil worker)
create function claim_outbox(p_channel text)
returns setof message_outbox language sql security definer set search_path = public as $$
  update message_outbox
     set status = 'sending', attempt = attempt + 1
   where id = (
     select id from message_outbox
      where status = 'pending' and channel = p_channel and next_attempt_at <= now()
      order by next_attempt_at, created_at
      limit 1 for update skip locked)
  returning *;
$$;
revoke execute on function claim_outbox(text) from public, anon, authenticated;
grant execute on function claim_outbox(text) to service_role;
```

Tabel v1.1 (`service_items`, `service_logs`) dibuat di migrasi terpisah saat fase v1.1.
Tabel `app_settings` (`max_users`, `signup_open`) beserta fungsi `used_signup_slots()`, `signup_status()`, dan trigger `enforce_signup_quota` pada `auth.users` dibuat di migrasi `0007_signup_quota.sql` (TASKS T4.6). Kuota dibaca dari database, bukan dari variabel lingkungan.

## 6. Keamanan Data: GRANT + RLS (migrasi 0002 dan 0003)

Dua lapis pertahanan, keduanya wajib:
1. **GRANT eksplisit** (hak tabel per role). Di dashboard Supabase, opsi *Automatically expose new tables and functions* (Data API > Default privileges for new entities) **dibiarkan tidak dicentang**. Tanpa GRANT, Postgres menolak query sebelum RLS dievaluasi.
2. **RLS aktif di semua tabel**, dengan kebijakan di bawah. Service role (cron dan worker) melewati RLS tetapi **tetap membutuhkan GRANT**.

Setiap migrasi yang membuat tabel atau fungsi baru wajib menyertakan GRANT-nya sendiri.

```sql
create function is_garage_member(gid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from garage_members where garage_id = gid and user_id = auth.uid())
$$;
create function is_garage_owner(gid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from garage_members where garage_id = gid and user_id = auth.uid() and role = 'owner')
$$;
```

| Tabel | Kebijakan untuk pengguna login |
|---|---|
| `profiles` | select baris sendiri (`id = auth.uid()`); update baris sendiri hanya pada kolom `display_name` dan `email_reminders` (dibatasi lewat GRANT kolom). Kolom nomor dan verifikasi ditulis server memakai client admin |
| `garages` | select bila anggota; update dan delete bila Owner; insert lewat fungsi `create_garage` |
| `garage_members` | select bila anggota garasi yang sama; delete bila Owner (bukan dirinya) atau baris sendiri (keluar); insert hanya lewat fungsi `accept_invite` / `create_garage` |
| `invites` | semua operasi hanya Owner garasi; penerimaan lewat fungsi `accept_invite(p_token_hash)` |
| `vehicles` | select, insert, update bila anggota; delete bila Owner |
| `tax_events` | select dan insert bila anggota garasi pemilik kendaraan |
| `consents` | select dan insert baris sendiri |
| `wa_verifications`, `reminders`, `message_outbox`, `inbound_messages`, `baileys_auth`, `wa_identities` | RLS aktif tanpa kebijakan (hanya service role) |

### Hak akses (GRANT)

Prinsip: `anon` tidak punya hak apa pun pada tabel atau fungsi aplikasi (semua halaman data butuh login). `authenticated` hanya mendapat hak yang sejajar dengan kebijakan RLS. Tabel internal hanya untuk `service_role`.

Supabase dapat tetap mewariskan hak sisa (`REFERENCES`, `TRIGGER`, `TRUNCATE`) ke `anon` dan `authenticated` pada tabel baru, walau opsi ekspos otomatis dimatikan (ditemukan saat push migrasi 0003). Karena itu pola wajib di **setiap** migrasi yang membuat tabel: `revoke all on table {tabel} from anon, authenticated;` lebih dulu, baru `grant` minimal. Jangan mengedit migrasi yang sudah di-push; perbaikan dibuat sebagai migrasi baru (lihat TASKS T2.5).

```sql
-- di akhir 0002_rls.sql (tabel inti)
grant select on profiles to authenticated;
grant update (display_name, email_reminders) on profiles to authenticated;
grant select, update, delete on garages to authenticated;          -- insert lewat create_garage()
grant select, delete on garage_members to authenticated;           -- insert lewat fungsi
grant select, insert, update, delete on invites to authenticated;
grant select, insert, update, delete on vehicles to authenticated;
grant select, insert on tax_events to authenticated;
grant select, insert on consents to authenticated;

grant select, insert, update, delete on all tables in schema public to service_role;

-- fungsi: cabut akses bawaan PUBLIC, beri hanya ke yang berhak
revoke execute on function create_garage(text), accept_invite(text),
  garage_members_view(uuid), transfer_ownership(uuid, uuid),
  is_garage_member(uuid), is_garage_owner(uuid) from public, anon;
grant execute on function create_garage(text), accept_invite(text),
  garage_members_view(uuid), transfer_ownership(uuid, uuid),
  is_garage_member(uuid), is_garage_owner(uuid) to authenticated;
revoke execute on function handle_new_user() from public, anon, authenticated;
```

```sql
-- di akhir 0003_engine.sql (tabel mesin pengingat): hanya service_role
grant select, insert, update, delete on all tables in schema public to service_role;
-- claim_outbox sudah di-grant ke service_role (lihat bagian 5)
```

Tabel `wa_verifications`, `reminders`, `message_outbox`, `inbound_messages`, `baileys_auth`, `wa_identities` **tidak** di-GRANT ke `anon` maupun `authenticated`. Server action yang perlu menulisnya (misalnya membuat kode verifikasi, mengubah nomor WA) memeriksa sesi pengguna lebih dulu, lalu memakai client admin.

Verifikasi: panggil `GET {SUPABASE_URL}/rest/v1/profiles` dengan anon key tanpa sesi login; hasil yang benar adalah galat `permission denied`, bukan daftar kosong.

Fungsi `security definer` yang wajib ada:
- `create_garage(p_name text) returns uuid`: membuat garasi dengan `owner_id = auth.uid()` dan baris `garage_members` role `owner`.
- `accept_invite(p_token_hash text) returns uuid`: validasi belum dipakai, belum dicabut, belum kedaluwarsa; tambah anggota role `member`; tandai `used_at` dan `used_by`.
- `garage_members_view(p_garage_id uuid)`: mengembalikan `user_id, display_name, role, wa_verified boolean, joined_at` untuk anggota garasi (tanpa nomor WA).
- `transfer_ownership(p_garage_id uuid, p_new_owner uuid)`: hanya Owner; tukar role.

## 7. Spesifikasi Enkripsi (`packages/shared/src/crypto.ts`)

Tujuan: jika isi database bocor, `nomor_wa`, `plat`, `nama_pemilik` dan isi pesan tidak terbaca.

- Algoritma: AES-256-GCM dengan `node:crypto`.
- Format string tersimpan: `v1.` + base64url(`iv(12 byte)` + `ciphertext` + `tag(16 byte)`). Awalan `v1` memilih kunci `ENC_KEY_V1` (memungkinkan rotasi).
- `iv` acak baru (`randomBytes(12)`) untuk setiap enkripsi. Jangan pernah memakai ulang.
- AAD (additional authenticated data) = nama kolom, misalnya `profiles.nomor_wa`, agar ciphertext tidak bisa dipindah antarkolom.
- API:
  ```ts
  encrypt(plain: string, aad: string): string
  decrypt(stored: string, aad: string): string        // throw bila gagal autentikasi
  blindIndex(normalized: string, purpose: 'wa' | 'plat'): string
  // blindIndex = hex(HMAC_SHA256(HMAC_KEY, `${purpose}:${normalized}`))
  ```
- Nilai **dinormalisasi dahulu** (lihat `phone.ts`, `plate.ts`) sebelum dienkripsi dan di-hash.
- Blind index hanya untuk `nomor_wa` (pencocokan pengirim balasan, unik) dan `plat` (cek duplikat per garasi). `nama_pemilik` tidak punya blind index.
- Kunci dibuat sekali: `openssl rand -base64 32`. Kunci berbeda untuk enkripsi dan HMAC.
- Dilarang: mencatat nilai plaintext (nomor, plat, nama, isi pesan) ke log.
- Wajib unit test: round trip, gagal bila AAD berbeda, gagal bila ciphertext diubah, blind index deterministik.

## 8. Normalisasi (`phone.ts`, `plate.ts`)

- Nomor: buang semua karakter non-digit. `0xxx` menjadi `62xxx`; `62xxx` tetap; awalan `+` diabaikan. Valid bila cocok `^628\d{8,12}$`, selain itu tolak.
- Plat: huruf besar, buang spasi dan tanda hubung. Valid bila cocok `^[A-Z]{1,2}\d{1,4}[A-Z]{0,3}$`.

## 9. Alur Teknis

### 9.1 Cron harian (`POST /api/cron/daily`)
1. Verifikasi header `Authorization: Bearer ${CRON_SECRET}`; selain itu 401.
2. Hitung `today` di zona Asia/Jakarta (tipe `date`, bukan timestamp).
3. Ambil semua kendaraan `active = true` beserta anggota garasinya (service role).
4. Panggil fungsi murni `computeDueReminders(vehicles, members, today)` dari `packages/shared`. Aturan:
   - Untuk tiap jatuh tempo (`tax_1y_due`, `stnk_5y_due`), `days = due - today`.
   - Untuk offset `o` dalam `[30, 7, 1]`: buat pengingat bila `days >= 0` dan `days <= o` dan `days >= o - 3`.
   - Satu pengingat per (penerima, kendaraan, jenis, offset, due_date). Insert dengan `on conflict do nothing` (kunci unik tabel `reminders`).
5. Batalkan (`cancelled`) pengingat `pending/queued/snoozed` yang `due_date`-nya tidak sama lagi dengan jatuh tempo kendaraan saat ini atau kendaraannya nonaktif.
6. Sertakan juga pengingat `snoozed` dengan `snoozed_until <= today`.
7. Kelompokkan per penerima. Untuk tiap penerima buat **satu** baris `message_outbox`:
   - Kanal `whatsapp` bila `wa_verified_at` ada dan `wa_opt_out = false`; selain itu kanal `email` bila `email_reminders = true`; selain itu lewati.
   - `dedupe_key = rem:{user_id}:{YYYY-MM-DD}:{channel}`.
   - `payload_enc` = enkripsi JSON `{ text, subject?, items: [{ n, reminder_id }], email?: { subject, text } }`. Teks WA dibuat oleh `buildReminderMessage` dan teks email oleh `buildReminderEmail(items, ctx)` (keduanya di shared); nomor urut `n` dimulai dari 1. Pada baris kanal `whatsapp`, siapkan juga `email` dengan `reason: 'wa_failed'` bila penerima punya email, agar fallback tidak perlu membangun ulang. Pada baris kanal `email`, `text` dan `subject` dibuat dengan `reason: 'no_wa'`.
   - Ubah status pengingat terkait menjadi `queued`.
8. Housekeeping: hapus `message_outbox` berstatus `sent/dead` lebih dari 30 hari, `inbound_messages` lebih dari 30 hari, `wa_verifications` kedaluwarsa lebih dari 1 hari, dan akun `auth.users` yang belum terverifikasi email lebih dari 24 jam (lewat `auth.admin.deleteUser`, agar slot kuota tidak terbuang).
9. Balas JSON `{ ok: true, created: n }`. Endpoint harus idempoten: panggilan kedua pada hari yang sama tidak menambah baris.

### 9.2 Worker mengirim (`outbox/consumer.ts`)
Loop tiap 10 detik, terpisah untuk kanal `whatsapp` dan `email`:
1. WhatsApp: lanjut hanya bila koneksi `open`, `now >= nextSendAt`, dan kuota harian (`DAILY_SEND_CAP`) belum habis.
2. `claim_outbox(channel)` mengambil satu baris. Dekripsi `payload_enc` dan nomor penerima.
3. Kirim. Sukses: `status = 'sent'`, simpan `sent_at` dan `wa_message_id`, ubah pengingat `queued` menjadi `sent`; atur `nextSendAt = now + acak(30..60 detik)` (hanya WhatsApp).
4. Gagal: `status = 'pending'`, `next_attempt_at` = +5 menit, +15 menit, +60 menit untuk percobaan ke-1, 2, 3; simpan `last_error` (tanpa data sensitif).
5. Setelah percobaan ke-3 gagal pada WhatsApp: `status = 'failed'` dan buat baris email baru (`dedupe_key` = `{key_lama}:email`, jika penerima punya email) dengan `text` dan `subject` diambil dari `payload.email` baris WA tersebut, agar fallback terkirim. Gagal total di email: `status = 'dead'` dan kirim alert admin.
6. Saat worker start: kembalikan baris `sending` yang lebih tua dari 10 menit menjadi `pending`.
7. Sebelum mengirim WA, tampilkan indikator mengetik 1-3 detik (`sendPresenceUpdate('composing')`).

### 9.3 Balasan masuk (`inbound/handler.ts`)
1. Dengarkan `messages.upsert` (type `notify`). Abaikan: grup (`@g.us`), status broadcast, `fromMe`, dan non-teks.
2. Simpan ke `inbound_messages`; `wa_message_id` unik menjamin pesan tidak diproses dua kali.
3. Resolusi pengirim: ubah JID menjadi nomor, normalisasi, hitung `blindIndex(…, 'wa')`, cari di `profiles.nomor_wa_hash`. Jika JID berbentuk `@lid`, gunakan tabel `wa_identities` (lihat bagian 12).
4. Parse teks dengan `parseCommand` (shared). Tata bahasa (setelah normalisasi: huruf kecil, buang tanda baca, rapikan spasi):
   - `^verif ([a-z0-9]{6})$`
   - `^(\d+ )?(sudah|udah|done|selesai|tunda|nanti|besok|batal|status|stop|berhenti|mulai|bantuan|help|menu)$`
5. Pengirim tidak dikenal: abaikan, kecuali `verif`.
6. Konteks target item: (a) jika ada `quoted_wa_message_id`, pakai baris outbox yang `wa_message_id`-nya cocok; (b) selain itu pakai baris outbox `reminder` berstatus `sent` terbaru untuk pengguna dalam 3 hari terakhir. Nomor `n` memetakan ke `items` pada payload.
7. Eksekusi:
   - `sudah`: terapkan aturan geser (PRD 6.6) pada `vehicles`, catat `tax_events`, tandai `reminders` terkait (`kendaraan + jenis + due_date`) sebagai `done`.
   - `tunda`: `reminders.status = 'snoozed'`, `snoozed_until = today + 1`.
   - `batal`: batalkan `tax_events` terakhir (belum `undone_at`, usia <= 10 menit), kembalikan `old_due`, kembalikan status pengingat.
   - `status`: balas ringkasan tiga jatuh tempo terdekat di garasi pengguna.
   - `stop` / `mulai`: ubah `wa_opt_out`.
   - `bantuan`: kirim daftar perintah.
8. Balasan bot melewati antrean khusus: jeda 2-5 detik, maksimal 20 balasan per pengirim per jam, tidak ikut jeda 30-60 detik global.
9. Verifikasi (`verify.ts`): cari baris `wa_verifications` aktif dengan kode tersebut; pastikan `blindIndex` nomor pengirim sama dengan `profiles.nomor_wa_hash` pemilik kode; jika cocok isi `wa_verified_at`, tandai kode terpakai, balas konfirmasi.

## 10. Abstraksi Kanal (`packages/shared/src/provider.ts`)

```ts
export interface OutgoingMessage {
  to: string;                    // nomor 62... atau alamat email
  text: string;
  subject?: string;              // hanya email
}
export interface SendResult { ok: boolean; messageId?: string; error?: string }
export interface IncomingMessage {
  id: string; from: string; text: string; quotedId?: string; isGroup: boolean;
}
export interface NotificationProvider {
  readonly channel: 'whatsapp' | 'email';
  send(msg: OutgoingMessage): Promise<SendResult>;
  onIncoming?(handler: (m: IncomingMessage) => Promise<void>): void;
  isReady(): boolean;
}
```
Implementasi MVP: `BaileysProvider` (apps/worker/src/wa/provider.ts) dan `EmailProvider` (apps/worker/src/email/provider.ts). Kode bisnis (consumer, handler) hanya boleh bergantung pada antarmuka ini, bukan pada Baileys. Implementasi masa depan: `CloudApiProvider`, `WebPushProvider`.

## 11. Baileys: Auth State, Koneksi, Pembatasan

- **Auth state di Supabase**: implementasikan `useSupabaseAuthState(supabase)` dengan bentuk yang sama seperti `useMultiFileAuthState` milik Baileys, tetapi menyimpan ke tabel `baileys_auth` (`id = 'creds'` dan `id = '{type}:{keyId}'`), memakai `BufferJSON` untuk serialisasi. Debounce penulisan `creds.update` (1-2 detik) dan kelompokkan `keys.set` dalam satu upsert batch agar tidak membebani database.
- **Login awal**: dukung QR (cetak di log worker sebagai teks) dan pairing code (`requestPairingCode`) lewat variabel `WA_PAIRING_PHONE` opsional.
- **Rekoneksi**: reconnect otomatis dengan backoff eksponensial (maks 5 menit) untuk semua penutupan koneksi kecuali `loggedOut`. Pada `loggedOut`: hentikan upaya, kirim alert admin, tunggu login ulang manual (runbook di bagian 13).
- **Pembatasan (anti-ban)**: jeda acak 30-60 detik antar pesan WA keluar, batas harian `DAILY_SEND_CAP`, tidak ada pesan ke nomor yang belum terverifikasi, tidak ada pesan massal identik di luar template, balasan dibatasi 20 per pengirim per jam.
- **Status koneksi** disimpan di memori dan diekspos ke `/health`.

## 12. Risiko Teknis dan Spike

| Risiko | Penanganan |
|---|---|
| Format identitas pengirim WhatsApp (JID biasa vs `@lid`) | Spike di TASKS T7.10: log bentuk JID dari pesan nyata. Bila `@lid`, simpan pemetaan ke `wa_identities` saat pesan verifikasi dan gunakan untuk pesan berikutnya |
| Free tier worker tidur saat idle | Ping `/health` tiap 5 menit dari cron-job.org; bila tetap tidur, pindah ke perangkat sendiri atau VPS murah |
| Supabase Free dijeda bila tidak aktif | Cron harian dan ping health menjaga aktivitas; pantau |
| Ukuran tabel `baileys_auth` | Debounce, bersihkan kunci lama (lebih dari 30 hari) saat housekeeping |
| SMTP bawaan Supabase dibatasi | Gunakan Brevo SMTP kustom di Supabase Auth |

## 13. Health, Alert, dan Runbook

- `GET /health` (worker) mengembalikan JSON `{ wa: 'open'|'connecting'|'closed', oldestPendingSec, lastSentAt, sentToday }`; status HTTP 200 bila `wa = open`, 503 bila tidak. cron-job.org memanggilnya tiap 5 menit dan mengirim email bila gagal.
- `alerts.ts` mengirim email ke `ADMIN_EMAIL` pada: koneksi WA terputus lebih dari 5 menit, `loggedOut`, baris outbox `dead`. Batasi satu email per jenis per jam.
- Runbook login ulang WA: buka log worker, pindai QR dengan nomor bot (Perangkat tertaut), atau gunakan pairing code; verifikasi `/health` kembali 200.

## 14. Konvensi Kode

- Satu tanggung jawab per file; fungsi murni di `packages/shared`.
- Validasi semua input server action dengan zod.
- Tanggal jatuh tempo bertipe `date` (string `YYYY-MM-DD`), tidak pernah timestamp. "Hari ini" selalu dihitung di Asia/Jakarta.
- Akses data pengguna memakai client dengan sesi pengguna (RLS). Client service role hanya di: `/api/cron/daily`, worker, dan fungsi admin.
- Batas impor `@garage/shared`: entry utama `@garage/shared` hanya berisi kode yang aman di browser dan server (phone, plate, dates, reminders, commands, messages, types, provider) dan **tidak** mengekspor `crypto.ts`. Enkripsi hanya lewat subpath `@garage/shared/crypto` (didefinisikan di `exports` pada `package.json` paket shared). Di `apps/web`, subpath itu hanya diimpor lewat `src/lib/crypto.ts` yang diawali `import 'server-only'`, sehingga impor dari komponen klien gagal saat build. Worker mengimpor `@garage/shared/crypto` langsung.
- Error ke pengguna: pesan Indonesia yang ramah, tanpa detail teknis.
- Commit kecil per tugas dengan pesan `T{id}: ringkasan`.
- Perintah standar yang harus selalu lulus: `pnpm lint`, `pnpm typecheck`, `pnpm test`.

## 15. Deployment

- **Web**: Vercel, root directory `apps/web`, install `pnpm install` di akar monorepo. Isi semua env web.
- **Worker**: `apps/worker/Dockerfile` (multi-stage, build dari akar monorepo dengan `pnpm --filter worker...`), deploy ke Koyeb/Render, port `PORT`, health check path `/health`.
- **cron-job.org**: job 1 `POST {APP_URL}/api/cron/daily` pukul 08:00 zona Asia/Jakarta dengan header `Authorization: Bearer {CRON_SECRET}`; job 2 `GET {worker_url}/health` tiap 5 menit dengan notifikasi gagal.
- **Supabase**: jalankan migrasi dengan CLI; aktifkan SMTP kustom Brevo di pengaturan Auth; atur URL situs dan redirect; pastikan *Default privileges for new entities* (Data API) tidak dicentang, lalu periksa Security Advisor dan badge eksposur Data API di Table Editor setelah migrasi.
