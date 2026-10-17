# Setup Supabase (gratis)

Panduan langkah demi langkah untuk tugas **T0.3**. Semua langkah di bawah dilakukan
oleh pemilik proyek di dashboard Supabase dan terminal lokal.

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
4. Bagian **Security settings** — lihat bagian 2 di bawah untuk isian yang benar.
5. Klik **Create new project** dan tunggu 2–3 menit sampai selesai provisioning.

## 2. Tiga pengaturan keamanan (penting)

Saat membuat project, ada tiga toggle di bagian **Security settings**. Nilai yang kita
pakai:

| Pengaturan | Nilai | Alasan |
|---|---|---|
| **Enable Data API** | ✅ **ON** | Wajib. Menyalakan PostgREST (REST API otomatis dari skema `public`). Library `@supabase/supabase-js` bergantung padanya; tanpa ini, panggilan `.from()` / `.rpc()` gagal. |
| **Automatically expose new tables** | ✅ **ON** (biarkan default) | Membuat tabel baru di skema `public` otomatis bisa dijangkau role `anon`/`authenticated`. Migrasi kita (ARCHITECTURE.md §5) tidak memuat `GRANT` eksplisit, jadi keamanan sepenuhnya lewat **RLS** (§6). |
| **Enable automatic RLS** | ✅ **ON** (default-nya OFF, jadi nyalakan) | Setiap tabel baru otomatis mengaktifkan RLS (fail-closed: tanpa policy, tidak ada yang bisa baca). Ini pengaman agar tidak ada tabel yang bocor karena lupa di-RLS. |

**Kenapa "Automatically expose new tables" dibiarkan ON (bukan OFF)?**

Pola yang lebih ketat adalah mematikannya (private-by-default) lalu menambah `GRANT ... TO
authenticated` di tiap migrasi. Namun migrasi di `ARCHITECTURE.md` (§5 dan §6) dirancang
tanpa `GRANT` eksplisit dan mengandalkan RLS. Karena dokumen keputusan tidak boleh diubah
agent, untuk proyek ini kita pakai **ON + RLS di semua tabel** (yang sudah dijamin oleh
migrasi `0002_rls.sql` di T2.2). Bila kelak ingin pindah ke pola `GRANT` eksplisit, itu
perlu keputusan pemilik proyek di `DECISIONS.md`.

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

Setelah `supabase link`, isi juga `supabase/config.toml` bila perlu (biasanya otomatis
terisi oleh `link`).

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
- `supabase link` selesai tanpa error (jalankan ulang `supabase link --project-ref ...`
  bila diminta ulang password).
- Di dashboard, project tampil dan **Project Settings → API** menampilkan URL + kunci.

Setelah ini selesai, lanjut ke **T0.4** (scaffold aplikasi web).
