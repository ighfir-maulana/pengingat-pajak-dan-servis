# Uji RLS dan GRANT (T2.2)

Hasil uji migrasi `0002_rls.sql` terhadap project Supabase (remote), dijalankan
lewat REST API (PostgREST + Supabase Auth) dengan anon key dan dua pengguna uji
(A dan B). Data uji dihapus kembali setelah pengujian.

**Ringkasan: 16/16 lulus.**

## Hasil

| # | Uji | Diharapkan | Hasil | Status |
|---|---|---|---|---|
| 1 | anon `GET /rest/v1/profiles` | `permission denied` | HTTP 401, code `42501`, message `permission denied` | ✅ |
| 2 | anon `GET /rest/v1/garages` | `permission denied` | HTTP 401, code `42501` | ✅ |
| 3 | anon `GET /rest/v1/garage_members` | `permission denied` | HTTP 401, code `42501` | ✅ |
| 4 | anon `GET /rest/v1/invites` | `permission denied` | HTTP 401, code `42501` | ✅ |
| 5 | anon `GET /rest/v1/vehicles` | `permission denied` | HTTP 401, code `42501` | ✅ |
| 6 | anon `GET /rest/v1/tax_events` | `permission denied` | HTTP 401, code `42501` | ✅ |
| 7 | anon `GET /rest/v1/consents` | `permission denied` | HTTP 401, code `42501` | ✅ |
| 8 | anon `GET /rest/v1/wa_verifications` | `permission denied` | HTTP 401, code `42501` | ✅ |
| 9 | anon `POST /rest/v1/rpc/create_garage` | `permission denied` | HTTP 401, `permission denied for function create_garage` | ✅ |
| 10 | A `rpc/create_garage` | membuat garasi | HTTP 200, mengembalikan UUID garasi | ✅ |
| 11 | A `GET /rest/v1/garages?id=eq.<garasi A>` | 1 baris | HTTP 200, 1 baris | ✅ |
| 12 | B `GET /rest/v1/garages?id=eq.<garasi A>` | 0 baris (RLS menyembunyikan) | HTTP 200, 0 baris | ✅ |
| 13 | B `GET /rest/v1/garage_members?garage_id=eq.<garasi A>` | 0 baris | HTTP 200, 0 baris | ✅ |
| 14 | B `PATCH /rest/v1/garages?id=eq.<garasi A>` | 0 baris / ditolak | HTTP 200, 0 baris berubah | ✅ |
| 15 | A `PATCH /rest/v1/profiles?id=eq.<A>` body `wa_verified_at` | `permission denied` | HTTP 403, code `42501`, `permission denied` | ✅ |
| 16 | A `PATCH /rest/v1/profiles?id=eq.<A>` body `display_name` | diizinkan | HTTP 200, 1 baris berubah | ✅ |

## Catatan

- **anon** tidak punya `GRANT` pada tabel maupun fungsi aplikasi, sehingga
  PostgREST mengembalikan HTTP 401 dengan kode PostgreSQL `42501`
  (`insufficient_privilege`, "permission denied"). Ini sesuai kriteria: bukan
  daftar kosong, melainkan penolakan.
- **Pengguna A vs B**: user B tidak dapat melihat garasi milik A (0 baris) dan
  tidak dapat mengubahnya. Kebijakan `is_garage_member`/`is_garage_owner`
  bekerja sebagaimana mestinya.
- **Kolom `profiles`**: user login hanya mendapat `GRANT UPDATE (display_name,
  email_reminders)`; mengubah `wa_verified_at` ditolak (HTTP 403), sedangkan
  `display_name` berhasil. Kolom nomor WA/verifikasi ditulis server via client
  admin.
- Data uji (dua pengguna auth, profil, garasi, keanggotaan) dihapus kembali
  setelah pengujian memakai service role.
- Kredensial (URL, anon key, service role key) tidak dicatat di dokumen ini.
