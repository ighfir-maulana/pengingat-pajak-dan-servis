# GarasiKita — Pengingat Pajak & Servis Kendaraan via WhatsApp

[![CI](https://github.com/ighfir-maulana/pengingat-pajak-dan-servis/actions/workflows/ci.yml/badge.svg)](https://github.com/ighfir-maulana/pengingat-pajak-dan-servis/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3ecf8e)

**Demo:** https://garasikita.vercel.app

Tanggal pajak tahunan, ganti STNK 5 tahunan, dan servis berkala biasanya
tersebar di STNK fisik dan ingatan masing-masing orang. Akibatnya sering
terlewat dan berujung denda. **GarasiKita** mencatat semua kendaraan keluarga
dalam satu "garasi" bersama, lalu mengirim pengingat lewat **WhatsApp**
(dengan email sebagai cadangan): H-30, H-7, dan H-1 untuk pajak dan STNK, serta
H-14 dan H-1 untuk servis. Pengguna cukup membalas `1 SUDAH` di WhatsApp untuk
mencatat pembayaran atau servis.

![Halaman depan GarasiKita](docs/screenshots/landing.png)

## Tampilan

| Dashboard garasi | Bot WhatsApp |
|---|---|
| ![Dashboard garasi dengan ringkasan jatuh tempo](docs/screenshots/dashboard.png) | ![Percakapan bot WhatsApp: perintah STATUS dan BANTUAN](docs/screenshots/whatsapp-bot.png) |

## Fitur

- **Garasi bersama keluarga**: undang anggota lewat link, atur pemilik, dan
  pindahkan kepemilikan.
- **Pengingat pajak, STNK, dan servis** (ganti oli, dan lain-lain) dengan
  interval yang bisa diatur.
- **Bot WhatsApp dua arah**:
  - `SUDAH` dan `TUNDA` untuk membalas pengingat.
  - `BATAL` untuk membatalkan dalam 10 menit.
  - `STATUS` untuk melihat jatuh tempo terdekat.
  - `STOP` dan `MULAI` untuk menghentikan atau menyalakan pengingat.
  - `BANTUAN` untuk daftar perintah.
- **Verifikasi nomor WhatsApp** dengan kode sekali pakai.
- **Email cadangan** bila WhatsApp gagal terkirim atau belum diverifikasi.
- **Riwayat dan undo** untuk setiap perubahan jatuh tempo.
- **Kuota pendaftaran, CAPTCHA, dan rate limit** untuk akun gratis.

## Arsitektur

```
 Browser ──► apps/web (Next.js, Vercel) ──► Supabase (Postgres + Auth + RLS)
                    ▲                               ▲
     cron harian ───┘ (Bearer secret)               │ service role
                                                    │
                       apps/worker (Node.js, Render, Docker)
                       ├─ WhatsApp (Baileys): kirim pengingat & proses perintah
                       └─ Email (SMTP): cadangan
```

- **Web tidak pernah mengirim pesan.** Web hanya menulis ke tabel
  `message_outbox`. Worker adalah satu-satunya pengirim dan penerima pesan
  (pola *outbox*), sehingga pengiriman bisa diulang dengan aman dan tidak
  dobel.
- **Logika murni** (normalisasi nomor dan plat, perhitungan tanggal, parser
  perintah, penyusun pesan, enkripsi) ada di `packages/shared` dan dipakai
  bersama oleh web dan worker.

```
apps/web         Next.js 16 (App Router, server actions), Tailwind CSS 4
apps/worker      Worker WhatsApp + email, berjalan di Docker
packages/shared  Logika bersama + tipe database
supabase/        Migrasi SQL (skema, RLS, fungsi) + uji keamanan SQL
docs/            Panduan setup & deploy
```

## Keamanan

- **Enkripsi data sensitif.**
  - Nomor WhatsApp, plat, nama pemilik, dan isi pesan disimpan terenkripsi
    **AES-256-GCM**, dengan rotasi kunci berversi.
  - Pencarian memakai *blind index* HMAC.
  - Dekripsi hanya terjadi di server.
- **Row Level Security** di semua tabel. Pengguna hanya bisa membaca dan
  mengubah data garasi tempat dia menjadi anggota. Hak tabel dipersempit
  hingga level kolom.
- **Operasi penting dijalankan atomik di database**: tandai lunas, undo,
  pindah kepemilikan, dan verifikasi WhatsApp.
- **Audit keamanan menyeluruh.** Semua temuan sudah diperbaiki dan diuji
  ulang ([`supabase/tests`](supabase/tests)). Contohnya:
  - Pengecekan keanggotaan di setiap perintah WhatsApp.
  - Perlindungan *open redirect* dan *login CSRF*.
  - Pembatasan laju pesan masuk.
  - Log tanpa data pribadi.
- **Kunci sesi WhatsApp bot** juga dienkripsi, dengan AAD berisi ID baris.
- **Rotasi kunci** lewat `pnpm rotate-keys` ([panduan](docs/key-rotation.md)).
- **Hak pengguna (UU PDP):** unduh data pribadi (JSON), hapus akun, berhenti
  menerima pesan, dan [prosedur insiden kebocoran](docs/incident-response.md)
  dengan pemberitahuan ≤ 3 × 24 jam.
- **Dependensi dipin versi persis**, dan `pnpm audit` bersih.

Lihat [SECURITY.md](SECURITY.md) untuk cara melaporkan celah keamanan.

## Kualitas

- ±300 unit test (Vitest) untuk logika bersama, worker, dan web.
- Lint (ESLint), typecheck (TypeScript strict), dan test dijalankan otomatis di
  GitHub Actions pada setiap push.

## Menjalankan secara lokal

Prasyarat: Node.js 22+, pnpm 12, dan Docker (untuk Supabase lokal).

```bash
pnpm install
supabase start                 # Postgres + Auth lokal, menerapkan migrasi
cp apps/web/.env.example apps/web/.env.local
cp apps/worker/.env.example apps/worker/.env
# isi variabel env (lihat komentar di file .env.example)
pnpm --filter ./apps/web dev
```

Perintah lain:

```bash
pnpm lint && pnpm typecheck && pnpm test
```

Panduan lengkap: [docs/dev.md](docs/dev.md),
[docs/setup-supabase.md](docs/setup-supabase.md),
[docs/deploy-web.md](docs/deploy-web.md),
[docs/deploy-worker.md](docs/deploy-worker.md).

## Dokumen perancangan

Proyek ini dibangun dari dokumen perancangan tertulis:

- [PRD.md](PRD.md): kebutuhan produk.
- [ARCHITECTURE.md](ARCHITECTURE.md): stack, skema, alur teknis.
- [DESIGN.md](DESIGN.md): desain visual.
- [DECISIONS.md](DECISIONS.md): keputusan teknis yang dikunci.
- [TASKS.md](TASKS.md): rencana pengerjaan per tugas.

## Lisensi

© 2026 Ighfir Maulana. All rights reserved. Kode ini dipublikasikan sebagai
portofolio. Lihat [LICENSE](LICENSE).
