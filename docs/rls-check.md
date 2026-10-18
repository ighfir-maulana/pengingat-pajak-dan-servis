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

---

# Uji T2.5: Migrasi 0004 (rapikan hak sisa)

Migrasi `0004_revoke_residual_grants.sql`:
1. `revoke all on all tables in schema public from anon, authenticated;`
2. Terbitkan ulang GRANT minimal untuk `authenticated` (persis ARCHITECTURE §6,
   termasuk `update (display_name, email_reminders)` pada `profiles`).
3. `service_role` tidak diubah.

## Akar masalah (`pg_default_acl`)

Default ACL milik role `postgres` di skema `public` masih memberi
`MAINTAIN, REFERENCES, TRIGGER, TRUNCATE` kepada `anon` dan `authenticated`
untuk setiap tabel baru (DML/SELECT/INSERT/UPDATE/DELETE tidak lagi diberikan).
Karena itu, setiap migrasi yang membuat tabel baru wajib
`revoke all on <tabel> from anon, authenticated;` lebih dulu, baru `grant`
minimal (pola di ARCHITECTURE §6).

## Hasil

| Cek | Hasil |
|---|---|
| `information_schema.role_table_grants` untuk `anon` | **kosong** (0 baris) |
| `information_schema.role_table_grants` untuk `authenticated` | hanya tabel inti sesuai spec: `profiles` SELECT; `garages` SELECT/UPDATE/DELETE; `garage_members` SELECT/DELETE; `invites` SELECT/INSERT/UPDATE/DELETE; `vehicles` SELECT/INSERT/UPDATE/DELETE; `tax_events` SELECT/INSERT; `consents` SELECT/INSERT |
| Tabel internal (`wa_verifications`, `reminders`, `message_outbox`, `inbound_messages`, `baileys_auth`, `wa_identities`) | **tanpa** grant ke `anon`/`authenticated` |
| `role_column_grants` `profiles` | `UPDATE` hanya pada `display_name` dan `email_reminders` |
| `routine_privileges` `PUBLIC`/`anon` (fungsi aplikasi) | tidak ada |
| `supabase migration list` | 0001–0004 `local`/`remote` cocok |
| `supabase db diff` | tidak dapat dijalankan: Docker Desktop tidak berjalan (butuh shadow database) |

Catatan: `routine_privileges` masih menampilkan `PUBLIC EXECUTE` pada
`rls_auto_enable` — itu fungsi event-trigger milik Supabase (fitur *automatic
RLS*), bukan fungsi aplikasi, sehingga dibiarkan.
