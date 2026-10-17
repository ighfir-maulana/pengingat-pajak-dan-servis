# Setup Supabase (gratis)

Panduan langkah demi langkah untuk tugas **T0.3**. Langkah di dashboard dilakukan oleh
pemilik proyek; `supabase init`/`link` dilakukan di terminal lokal.

> Catatan: proyek ini memakai **anon key** dan **service role key** klasik (sesuai
> `ARCHITECTURE.md` bagian 4). Supabase mengumumkan deprecation kunci `anon`/`service_role`
> menjelang akhir 2026 dan mengarahkan ke kunci `publishable`/`secret` — kunci lama tetap
> berfungsi, jadi untuk sekarang kita tetap pakai `anon` + `service_role`.

## 1. Buat akun dan project

1. Buka <https://supabase.com> dan daftar (GitHub / Google / email).
2. Di dashboard, klik **New project**.
3. Isi form:
   - **Organization**: buat baru jika belum ada (mis. `pengingat`).
   - **Name**: bebas, mis. `pengingat-pajak`.
   - **Database password**: buat yang kuat dan **simpan baik-baik** — password ini
     akan diminta saat `supabase link`.
   - **Region**: pilih yang terdekat. Untuk Indonesia biasanya **Singapore
     (ap-southeast-1)**.
   - **Plan**: Free.
4. Bagian **Security settings** — isi sesuai bagian 2 di bawah.
5. Klik **Create new project** dan tunggu 2–3 menit sampai provisioning selesai.

## 2. Pengaturan keamanan (keputusan D-24)

| Pengaturan | Nilai | Alasan |
|---|---|---|
| **Enable Data API** | ✅ **ON** | Wajib. Menyalakan PostgREST (REST API otomatis). Tanpa ini, `@supabase/supabase-js` tidak bisa `.from()` / `.rpc()`. |
| **Automatically expose new tables and functions** | ❌ **OFF** (tidak dicentang) | Keputusan **D-24**: akses lewat **GRANT eksplisit + RLS** di semua tabel. `anon` tanpa akses tabel; tabel internal hanya `service_role`. |
| **Enable automatic RLS** | ✅ **ON** (default-nya OFF, nyalakan) | Pengaman ekstra (fail-closed): tabel baru otomatis RLS aktif. Migrasi `0002_rls.sql` juga mengaktifkan RLS secara eksplisit. |

### Project yang SUDAH dibuat

Bila project sudah dibuat dengan opsi expose **ON** (default), matikan lewat:
**Integrations → Data API → Default privileges for new entities → matikan (OFF)**.

### Kenapa OFF + GRANT eksplisit (bukan dibiarkan ON)?

Keputusan **D-24** (DECISIONS.md) memakai dua lapis pertahanan:

1. **GRANT eksplisit** per tabel per role — ditulis di migrasi `0002_rls.sql` (tabel inti)
   dan `0003_engine.sql` (tabel mesin pengingat), persis seperti ARCHITECTURE.md bagian 6.
2. **RLS aktif di semua tabel** dengan kebijakan sesuai ARCHITECTURE.md bagian 6.

Tanpa GRANT, Postgres menolak query sebelum RLS dievaluasi. `anon` tidak punya hak apa pun;
`authenticated` hanya hak yang sejajar dengan kebijakan RLS; tabel mesin pengingat hanya
`service_role`. Untuk dev lokal, `supabase/config.toml` sudah diset
`auto_expose_new_tables = false` agar `supabase start` konsisten dengan cloud.

## 3. Catat URL, anon key, dan service role key

1. Buka **Project Settings → API** (atau **Connect**).
2. Catat tiga nilai berikut (akan diisi ke `.env`):
   - **Project URL** → bentuknya `https://<project-ref>.supabase.co`.
   - **anon public key** → mulai dengan `sb_publishable_` atau `eyJ...`.
   - **service_role key** → mulai dengan `sb_secret_` atau `eyJ...` — **RAHASIA**, jangan
     pernah dimasukkan ke kode sisi klien atau di-commit.

## 4. Instal Supabase CLI

Pilih salah satu (verifikasi dengan `supabase --version`):

- **Windows (PowerShell)**:
  - `scoop install supabase`, atau
  - `npm install -g supabase`
- **macOS / Linux**: `brew install supabase`

## 5. Login CLI

```bash
supabase login
```

Ini membuka browser untuk membuat token akses pribadi. Ikuti alurnya sampai muncul
konfirmasi berhasil.

## 6. Init dan link di akar repo

Jalankan dari **akar monorepo** (folder yang memuat `pnpm-workspace.yaml`):

```bash
# membuat supabase/config.toml
supabase init

# menautkan project (minta DB password, bukan password dashboard)
supabase link --project-ref <PROJECT_REF>
```

`<PROJECT_REF>` bisa dilihat dari Project URL: `https://<PROJECT_REF>.supabase.co`.

## 7. Isi file .env

Salin contoh ke file lokal dan isi nilainya:

```bash
cp apps/web/.env.example   apps/web/.env.local
cp apps/worker/.env.example apps/worker/.env
```

| Variabel | Diisi dari |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` (web) / `SUPABASE_URL` (worker) | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | service role key |

Kunci `ENC_KEY_V1` dan `HMAC_KEY` dibuat sekali dengan `openssl rand -base64 32`
(masing-masing terpisah). Ini dikerjakan pada tugas enkripsi (T1.3), belum wajib sekarang.

## 8. Verifikasi

- `supabase/config.toml` ada di akar.
- `supabase link` selesai tanpa error (buktinya file `supabase/.temp/linked-project.json`).
- Di dashboard, pastikan **Default privileges for new entities** (Data API) dalam keadaan
  **OFF**.
- (Dicek penuh di T2.2) `GET {SUPABASE_URL}/rest/v1/profiles` dengan anon key tanpa login
  harus menghasilkan galat `permission denied`, bukan daftar kosong.

Setelah ini selesai, lanjut ke **T0.4** (scaffold aplikasi web).
