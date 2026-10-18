-- 0004_revoke_residual_grants.sql
-- Rapikan hak sisa yang diwariskan Supabase (MAINTAIN/REFERENCES/TRIGGER/TRUNCATE)
-- ke anon/authenticated. Lihat ARCHITECTURE.md bagian 6 dan TASKS T2.5.
-- Migrasi baru; jangan mengedit migrasi yang sudah di-push.

-- 1. Cabut SEMUA hak tabel dari anon dan authenticated (semua tabel public).
revoke all on all tables in schema public from anon, authenticated;

-- 2. Terbitkan ulang GRANT minimal untuk authenticated, persis ARCHITECTURE §6.
grant select on profiles to authenticated;
grant update (display_name, email_reminders) on profiles to authenticated;
grant select, update, delete on garages to authenticated;
grant select, delete on garage_members to authenticated;
grant select, insert, update, delete on invites to authenticated;
grant select, insert, update, delete on vehicles to authenticated;
grant select, insert on tax_events to authenticated;
grant select, insert on consents to authenticated;

-- anon tetap tanpa hak apa pun.
-- Tabel internal (wa_verifications, reminders, message_outbox, inbound_messages,
-- baileys_auth, wa_identities) tidak diberi hak ke authenticated.
-- service_role tidak diubah (haknya dari migrasi sebelumnya).

-- 3. Pastikan fungsi aplikasi tidak dapat dieksekusi PUBLIC/anon.
revoke execute on function create_garage(text), accept_invite(text),
  garage_members_view(uuid), transfer_ownership(uuid, uuid),
  is_garage_member(uuid), is_garage_owner(uuid) from public, anon;
revoke execute on function handle_new_user() from public, anon, authenticated;
revoke execute on function claim_outbox(text) from public, anon, authenticated;
