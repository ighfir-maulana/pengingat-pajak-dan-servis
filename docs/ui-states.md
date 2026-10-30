# Keadaan UI (T8.3)

Acuan: `DESIGN.md` bagian 7. Legenda: ✅ ada, — tidak berlaku, catatan di akhir.

## Ringkasan global

| Keadaan | Implementasi |
|---|---|
| Memuat | `app/(app)/loading.tsx` (skeleton kartu), `app/(app)/garages/[id]/loading.tsx` (kartu kendaraan), `app/invite/[token]/loading.tsx`. Tanpa spinner layar penuh. |
| Kosong | `EmptyState` untuk garasi, kendaraan, dan riwayat; teks kosong untuk undangan. |
| Galat form | Pesan di bawah field (react-hook-form + zod); fokus pindah ke field pertama yang salah (default RHF). Galat server ditampilkan inline dengan `role="alert"`. |
| Galat sistem | `app/error.tsx` dan `app/(app)/error.tsx`: "Terjadi kesalahan. Coba lagi sebentar." + tombol **Coba lagi** / **Kembali**. Galat query Supabase yang penting dilempar ke boundary. |
| Berhasil | Toast sonner ±3 detik (mis. "Kendaraan disimpan", "Link undangan dibuat"). |
| Tidak berwenang | `app/(app)/unauthorized/page.tsx`: "Kamu tidak punya akses ke halaman ini" + **Kembali**. |
| Tidak ditemukan | `app/not-found.tsx`: "Halaman tidak ditemukan" + **Kembali**. |

## Daftar periksa per halaman

| Halaman | Memuat | Kosong | Galat | Tidak berwenang | Berhasil |
|---|---|---|---|---|---|
| `/login` | — (form klien) | — | Field + pesan server inline; notice akun dihapus | — (sudah login dialihkan ke `/garages`) | Redirect ke `/garages` |
| `/register` | — (form klien) | — | Field + pesan server inline | — | Pesan konfirmasi / redirect |
| `/verify-wa` | Skeleton grup `(app)` | Langkah 1 (isi nomor) | Nomor tidak valid, kode kedaluwarsa, galat server inline | Layout `(app)` → login | Langkah 3 "Selesai" + **Lanjut** |
| `/garages` | Skeleton grup | `EmptyState` "Belum ada garasi" + **Buat garasi** | Error boundary; galat query dilempar | — (hanya garasi sendiri via RLS) | Toast "Garasi dibuat" |
| `/garages/[id]` | Skeleton kartu (`loading.tsx`) | `EmptyState` "Belum ada kendaraan" + **Tambah kendaraan** | Error boundary; galat query dilempar | Garasi tak terlihat → `/unauthorized` | Toast aksi (tandai dibayar, hapus, aktif/nonaktif) |
| `/garages/[id]/vehicles/new` | Skeleton kartu (`[id]/loading`) | Form | Field + galat server inline | Redirect `/unauthorized` | Toast "Kendaraan disimpan" + redirect |
| `/garages/[id]/vehicles/[vid]` | Skeleton kartu (`[id]/loading`) | Riwayat: "Belum ada riwayat perubahan." | Error boundary; kendaraan hilang → 404 | Garasi tak terlihat → `/unauthorized` | Toast (tandai dibayar, aktif/nonaktif, hapus) |
| `/garages/[id]/vehicles/[vid]/edit` | Skeleton kartu (`[id]/loading`) | Form | Field + galat server inline | Garasi tak terlihat → `/unauthorized` | Toast "Perubahan disimpan" |
| `/garages/[id]/members` | Skeleton kartu (`[id]/loading`) | Undangan: "Belum ada undangan aktif." (anggota selalu ≥1) | Galat fungsi anggota → `/unauthorized` | Redirect `/unauthorized` | Toast (link dibuat/dicabut, anggota dikeluarkan/ditransfer) |
| `/settings` | Skeleton grup | — | Field + galat inline; error boundary | Layout `(app)` → login | Toast nama/preferensi; hapus akun → `/login?deleted=1` |
| `/invite/[token]` | Skeleton undangan | — | Kartu galat khusus (dipakai/dicabut/kedaluwarsa/tidak ditemukan) | — (publik; tawarkan masuk/daftar) | Redirect ke garasi |
| `/privacy` | — (statis) | — | — | — | — |
| `/admin/status` | Skeleton grup `(app)` | — | `/health` worker tidak terbaca → label "Tidak diketahui"; galat query dilempar ke boundary | Bukan `ADMIN_EMAIL` → `/unauthorized` | — (halaman baca-saja, diperbarui tiap muat) |

## Catatan

- Halaman di bawah `/garages/[id]` tanpa `loading.tsx` sendiri memakai skeleton kartu
  dari `garages/[id]/loading.tsx`; halaman lain di grup `(app)` memakai
  `app/(app)/loading.tsx`.
- Halaman yang memakai RLS (`garages/[id]`, `members`, kendaraan baru) mengalihkan ke
  `/unauthorized` ketika baris tidak terlihat, agar tidak membocorkan keberadaan data.
- Kendaraan yang benar-benar tidak ada (mis. sudah dihapus) memakai 404.
- Form yang sukses melakukan redirect tetap menampilkan toast sebelum navigasi (bila memungkinkan).
- `/admin/status` hanya membaca status worker (`WORKER_HEALTH_URL`); kegagalan jaringan
  ditampilkan sebagai "Tidak diketahui" tanpa membocorkan detail.

## Cara memeriksa manual

1. **Memuat**: buka `/garages/[id]` dengan jaringan lambat (DevTools → Slow 3G) → skeleton kartu.
2. **Kosong**: akun tanpa garasi → `/garages`; garasi tanpa kendaraan → dasbor.
3. **Galat**: matikan sementara koneksi database/env → halaman menampilkan "Terjadi kesalahan" + **Coba lagi**.
4. **Tidak berwenang**: buka `/garages/<id-garasi-orang-lain>` → `/unauthorized`.
5. **404**: buka `/garages/<id>/vehicles/<vid-acak>` → halaman tidak ditemukan.
6. **Berhasil**: simpan kendaraan → toast "Kendaraan disimpan" lalu pindah ke detail.
