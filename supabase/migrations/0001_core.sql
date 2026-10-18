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
