-- 0002_rls.sql
-- RLS + GRANT eksplisit + fungsi security definer untuk tabel inti (0001_core).
-- Lihat ARCHITECTURE.md bagian 6.

-- ============================================================
-- 1. Aktifkan RLS di semua tabel inti
-- ============================================================
alter table profiles enable row level security;
alter table wa_verifications enable row level security;
alter table garages enable row level security;
alter table garage_members enable row level security;
alter table invites enable row level security;
alter table vehicles enable row level security;
alter table tax_events enable row level security;
alter table consents enable row level security;

-- ============================================================
-- 2. Fungsi helper keanggotaan
-- ============================================================
create function is_garage_member(gid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from garage_members where garage_id = gid and user_id = auth.uid())
$$;

create function is_garage_owner(gid uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from garage_members where garage_id = gid and user_id = auth.uid() and role = 'owner')
$$;

-- ============================================================
-- 3. Kebijakan RLS (untuk pengguna login)
-- ============================================================

-- profiles: select dan update baris sendiri. Kolom yang boleh di-update
-- dibatasi lewat GRANT kolom (display_name, email_reminders).
create policy profiles_select_own on profiles
  for select to authenticated
  using (id = auth.uid());
create policy profiles_update_own on profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- garages: select bila anggota; update/delete bila Owner.
-- Insert hanya lewat fungsi create_garage().
create policy garages_select_member on garages
  for select to authenticated
  using (is_garage_member(id));
create policy garages_update_owner on garages
  for update to authenticated
  using (is_garage_owner(id))
  with check (is_garage_owner(id));
create policy garages_delete_owner on garages
  for delete to authenticated
  using (is_garage_owner(id));

-- garage_members: select bila anggota garasi yang sama.
-- Delete: Owner boleh mengeluarkan anggota lain; member boleh keluar sendiri.
-- Owner tidak boleh keluar sebelum transfer (PRD 6.3).
-- Insert hanya lewat create_garage()/accept_invite().
create policy garage_members_select_member on garage_members
  for select to authenticated
  using (is_garage_member(garage_id));
create policy garage_members_delete on garage_members
  for delete to authenticated
  using (
    (is_garage_owner(garage_id) and user_id <> auth.uid())
    or (user_id = auth.uid() and not is_garage_owner(garage_id))
  );

-- invites: semua operasi hanya Owner garasi.
-- Penerimaan lewat fungsi accept_invite().
create policy invites_select_owner on invites
  for select to authenticated
  using (is_garage_owner(garage_id));
create policy invites_insert_owner on invites
  for insert to authenticated
  with check (is_garage_owner(garage_id));
create policy invites_update_owner on invites
  for update to authenticated
  using (is_garage_owner(garage_id))
  with check (is_garage_owner(garage_id));
create policy invites_delete_owner on invites
  for delete to authenticated
  using (is_garage_owner(garage_id));

-- vehicles: select/insert/update bila anggota; delete bila Owner.
create policy vehicles_select_member on vehicles
  for select to authenticated
  using (is_garage_member(garage_id));
create policy vehicles_insert_member on vehicles
  for insert to authenticated
  with check (is_garage_member(garage_id));
create policy vehicles_update_member on vehicles
  for update to authenticated
  using (is_garage_member(garage_id))
  with check (is_garage_member(garage_id));
create policy vehicles_delete_owner on vehicles
  for delete to authenticated
  using (is_garage_owner(garage_id));

-- tax_events: select dan insert bila anggota garasi pemilik kendaraan.
create policy tax_events_select_member on tax_events
  for select to authenticated
  using (
    exists (
      select 1 from vehicles v
       where v.id = tax_events.vehicle_id
         and is_garage_member(v.garage_id)
    )
  );
create policy tax_events_insert_member on tax_events
  for insert to authenticated
  with check (
    exists (
      select 1 from vehicles v
       where v.id = tax_events.vehicle_id
         and is_garage_member(v.garage_id)
    )
  );

-- consents: select dan insert baris sendiri.
create policy consents_select_own on consents
  for select to authenticated
  using (user_id = auth.uid());
create policy consents_insert_own on consents
  for insert to authenticated
  with check (user_id = auth.uid());

-- wa_verifications: RLS aktif tanpa kebijakan (hanya service_role).

-- ============================================================
-- 4. Fungsi security definer
-- ============================================================

create function create_garage(p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_garage_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  insert into garages (name, owner_id)
  values (p_name, auth.uid())
  returning id into v_garage_id;

  insert into garage_members (garage_id, user_id, role)
  values (v_garage_id, auth.uid(), 'owner');

  return v_garage_id;
end $$;

create function accept_invite(p_token_hash text) returns uuid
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

  insert into garage_members (garage_id, user_id, role)
  values (v_invite.garage_id, v_user_id, 'member')
  on conflict (garage_id, user_id) do nothing;

  update invites
     set used_at = now(), used_by = v_user_id
   where id = v_invite.id;

  return v_invite.garage_id;
end $$;

create function garage_members_view(p_garage_id uuid)
returns table (
  user_id uuid,
  display_name text,
  role text,
  wa_verified boolean,
  joined_at timestamptz
)
language plpgsql security definer stable set search_path = public as $$
begin
  if not is_garage_member(p_garage_id) then
    raise exception 'not a member';
  end if;

  return query
    select gm.user_id,
           p.display_name,
           gm.role,
           (p.wa_verified_at is not null) as wa_verified,
           gm.joined_at
      from garage_members gm
      join profiles p on p.id = gm.user_id
     where gm.garage_id = p_garage_id
     order by gm.joined_at;
end $$;

create function transfer_ownership(p_garage_id uuid, p_new_owner uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'not authenticated';
  end if;
  if not is_garage_owner(p_garage_id) then
    raise exception 'hanya owner yang dapat memindahkan kepemilikan';
  end if;
  if p_new_owner = v_user_id then
    raise exception 'target harus anggota lain';
  end if;
  if not exists (
    select 1 from garage_members
     where garage_id = p_garage_id and user_id = p_new_owner
  ) then
    raise exception 'target bukan anggota garasi';
  end if;

  update garage_members set role = 'member'
   where garage_id = p_garage_id and user_id = v_user_id;
  update garage_members set role = 'owner'
   where garage_id = p_garage_id and user_id = p_new_owner;
  update garages set owner_id = p_new_owner
   where id = p_garage_id;
end $$;

-- ============================================================
-- 5. GRANT dan REVOKE (persis ARCHITECTURE.md bagian 6)
-- ============================================================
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
