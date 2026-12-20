-- 0012_security_hardening.sql
-- Perbaikan hasil audit keamanan (lihat FINAL-REPORT audit 2026-12-20).
-- Migrasi baru; jangan mengedit migrasi yang sudah di-push.

-- ============================================================
-- 1. garages.owner_id hanya boleh berubah lewat transfer_ownership().
-- ============================================================
revoke update on garages from authenticated;
grant update (name) on garages to authenticated;

-- ============================================================
-- 2. vehicles: garage_id dan created_by tidak boleh diubah klien.
-- ============================================================
create function vehicles_guard_update() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user = 'authenticated' then
    if new.garage_id is distinct from old.garage_id then
      raise exception 'garage_id tidak boleh diubah';
    end if;
    if new.created_by is distinct from old.created_by then
      raise exception 'created_by tidak boleh diubah';
    end if;
  end if;
  return new;
end $$;
create trigger vehicles_guard_update before update on vehicles
for each row execute function vehicles_guard_update();

create function vehicles_guard_insert() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user = 'authenticated' then
    new.created_by := auth.uid();
  end if;
  return new;
end $$;
create trigger vehicles_guard_insert before insert on vehicles
for each row execute function vehicles_guard_insert();

-- ============================================================
-- 3. tax_events / service_logs: kolom riwayat dipaksa server bila
--    disisipkan oleh pengguna (langsung atau lewat fungsi security invoker).
-- ============================================================
create function history_guard_insert() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user = 'authenticated' then
    new.actor_user_id := auth.uid();
    new.source := 'web';
    new.created_at := now();
    new.undone_at := null;
  elsif new.created_at > now() then
    new.created_at := now();
  end if;
  return new;
end $$;
create trigger tax_events_guard_insert before insert on tax_events
for each row execute function history_guard_insert();
create trigger service_logs_guard_insert before insert on service_logs
for each row execute function history_guard_insert();

-- ============================================================
-- 4. profiles.display_name dibatasi 1..40 karakter.
-- ============================================================
update profiles set display_name = left(display_name, 40)
 where char_length(display_name) > 40;
update profiles set display_name = 'Pengguna'
 where char_length(btrim(display_name)) = 0;
alter table profiles add constraint profiles_display_name_len
  check (char_length(display_name) between 1 and 40);

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_name text;
begin
  v_name := left(btrim(coalesce(
    nullif(btrim(new.raw_user_meta_data->>'display_name'), ''),
    split_part(new.email, '@', 1),
    'Pengguna'
  )), 40);
  if v_name is null or v_name = '' then
    v_name := 'Pengguna';
  end if;
  insert into profiles (id, display_name) values (new.id, v_name);
  return new;
end $$;
revoke execute on function handle_new_user() from public, anon, authenticated;

-- ============================================================
-- 5. Keluar/dikeluarkan dari garasi: batalkan pengingat terbuka
--    orang itu untuk kendaraan garasi tersebut.
-- ============================================================
create function garage_members_after_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update reminders r
     set status = 'cancelled'
    from vehicles v
   where v.id = r.vehicle_id
     and v.garage_id = old.garage_id
     and r.user_id = old.user_id
     and r.status in ('pending', 'queued', 'sent', 'snoozed');
  -- Undangan yang dibuat orang itu untuk garasi ini ikut dicabut.
  update invites
     set revoked_at = now()
   where garage_id = old.garage_id
     and created_by = old.user_id
     and used_at is null
     and revoked_at is null;
  return old;
end $$;
revoke execute on function garage_members_after_delete() from public, anon, authenticated;
create trigger garage_members_after_delete after delete on garage_members
for each row execute function garage_members_after_delete();

-- ============================================================
-- 6. accept_invite: pembuat undangan harus masih Owner garasi.
-- ============================================================
create or replace function accept_invite(p_token_hash text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_user_id uuid := auth.uid();
  v_invite invites%rowtype;
begin
  if v_user_id is null then
    raise exception 'not authenticated';
  end if;

  select * into v_invite
    from invites
   where token_hash = p_token_hash
   for update;

  if not found then
    raise exception 'undangan tidak ditemukan';
  end if;
  if v_invite.used_at is not null then
    raise exception 'undangan sudah dipakai';
  end if;
  if v_invite.revoked_at is not null then
    raise exception 'undangan dicabut';
  end if;
  if v_invite.expires_at <= now() then
    raise exception 'undangan kedaluwarsa';
  end if;
  if v_invite.created_by is null or not exists (
    select 1 from garage_members
     where garage_id = v_invite.garage_id
       and user_id = v_invite.created_by
       and role = 'owner'
  ) then
    raise exception 'undangan dicabut';
  end if;

  insert into garage_members (garage_id, user_id, role)
  values (v_invite.garage_id, v_user_id, 'member')
  on conflict (garage_id, user_id) do nothing;

  update invites
     set used_at = now(), used_by = v_user_id
   where id = v_invite.id;

  return v_invite.garage_id;
end $$;
revoke execute on function accept_invite(text) from public, anon;
grant execute on function accept_invite(text) to authenticated;

-- ============================================================
-- 7. transfer_ownership: kunci baris target, promosikan dulu, cabut
--    undangan Owner lama.
-- ============================================================
create or replace function transfer_ownership(p_garage_id uuid, p_new_owner uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_user_id uuid := auth.uid();
  v_rows int;
begin
  if v_user_id is null then
    raise exception 'not authenticated';
  end if;
  if p_new_owner = v_user_id then
    raise exception 'target harus anggota lain';
  end if;

  perform 1 from garages where id = p_garage_id for update;
  perform 1 from garage_members
    where garage_id = p_garage_id and user_id in (v_user_id, p_new_owner)
    for update;

  if not is_garage_owner(p_garage_id) then
    raise exception 'hanya owner yang dapat memindahkan kepemilikan';
  end if;

  update garage_members set role = 'owner'
   where garage_id = p_garage_id and user_id = p_new_owner;
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'target bukan anggota garasi';
  end if;

  update garage_members set role = 'member'
   where garage_id = p_garage_id and user_id = v_user_id;
  update garages set owner_id = p_new_owner
   where id = p_garage_id;
  update invites
     set revoked_at = now()
   where garage_id = p_garage_id
     and created_by = v_user_id
     and used_at is null
     and revoked_at is null;
end $$;
revoke execute on function transfer_ownership(uuid, uuid) from public, anon;
grant execute on function transfer_ownership(uuid, uuid) to authenticated;

-- ============================================================
-- 8. wa_verifications mengikat nomor yang diminta; nomor baru disimpan
--    di sini sampai worker membuktikan kepemilikan.
-- ============================================================
alter table wa_verifications add column phone_hash text;
alter table wa_verifications add column phone_enc text;

-- Lepaskan klaim nomor yang belum terverifikasi (pemesanan nomor).
update profiles
   set nomor_wa_hash = null, nomor_wa_enc = null
 where wa_verified_at is null
   and nomor_wa_hash is not null;

-- ============================================================
-- 9. Verifikasi atomik dipanggil worker (service_role).
-- ============================================================
create function consume_wa_verification(
  p_code text,
  p_sender_hash text,
  p_lid_jid text
) returns table (user_id uuid, phone_enc text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_ver wa_verifications%rowtype;
begin
  select * into v_ver from wa_verifications
   where code = upper(p_code) and used_at is null
   for update;
  if not found or v_ver.expires_at <= now() then
    raise exception 'invalid';
  end if;
  if v_ver.phone_hash is null or v_ver.phone_hash <> p_sender_hash then
    raise exception 'wrong_number';
  end if;

  -- Nomor yang sama milik profil lain tetapi belum terverifikasi dilepas.
  update profiles
     set nomor_wa_hash = null, nomor_wa_enc = null
   where nomor_wa_hash = p_sender_hash
     and id <> v_ver.user_id
     and wa_verified_at is null;
  if exists (
    select 1 from profiles
     where nomor_wa_hash = p_sender_hash and id <> v_ver.user_id
  ) then
    raise exception 'wrong_number';
  end if;

  -- Pemetaan LID lama untuk nomor ini atau nomor lama profil dihapus.
  delete from wa_identities w
   where w.phone_hash = p_sender_hash
      or w.phone_hash = (select p.nomor_wa_hash from profiles p where p.id = v_ver.user_id);
  if p_lid_jid is not null then
    insert into wa_identities (jid, phone_hash, updated_at)
    values (p_lid_jid, p_sender_hash, now())
    on conflict (jid) do update
      set phone_hash = excluded.phone_hash, updated_at = excluded.updated_at;
  end if;

  update profiles
     set nomor_wa_hash = v_ver.phone_hash,
         nomor_wa_enc = v_ver.phone_enc,
         wa_verified_at = now(),
         wa_opt_out = case
           when nomor_wa_hash is distinct from v_ver.phone_hash then false
           else wa_opt_out
         end
   where id = v_ver.user_id;

  update wa_verifications set used_at = now() where id = v_ver.id;
  -- Kode lain yang masih aktif untuk user ini tidak berlaku lagi.
  update wa_verifications set used_at = now()
   where wa_verifications.user_id = v_ver.user_id and used_at is null;

  return query select v_ver.user_id, v_ver.phone_enc;
end $$;
revoke execute on function consume_wa_verification(text, text, text) from public, anon, authenticated;
grant execute on function consume_wa_verification(text, text, text) to service_role;
