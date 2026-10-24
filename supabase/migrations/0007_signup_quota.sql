-- T4.6: pendaftaran terbuka dengan kuota akun (D-24, D-25).
-- Nilai kuota disimpan di database agar pendaftaran langsung ke Supabase Auth
-- (anon key publik) tetap terkena batas.
create table app_settings (
  key text primary key,
  value text not null
);

alter table app_settings enable row level security;

revoke all on table app_settings from anon, authenticated;
grant select, insert, update, delete on table app_settings to service_role;

insert into app_settings (key, value) values
  ('max_users', '30'),
  ('signup_open', 'true')
on conflict (key) do nothing;

-- Slot terpakai: akun terverifikasi + akun belum terverifikasi berumur < 24 jam.
create function used_signup_slots() returns int
language sql security definer set search_path = public as $$
  select count(*)::int
  from auth.users
  where email_confirmed_at is not null
     or (email_confirmed_at is null and created_at > now() - interval '24 hours');
$$;

create function signup_status()
returns table (used int, "max" int, "open" boolean)
language sql security definer set search_path = public as $$
  select
    used_signup_slots(),
    coalesce((select value::int from app_settings where key = 'max_users'), 30),
    coalesce((select value::boolean from app_settings where key = 'signup_open'), true);
$$;

-- Penegakan utama: berlaku juga untuk pendaftaran langsung ke Supabase Auth.
create function enforce_signup_quota() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_max int;
  v_open boolean;
  v_used int;
begin
  -- Serialkan pendaftaran agar dua permintaan bersamaan tidak melewati kuota.
  perform pg_advisory_xact_lock(hashtext('signup_quota')::bigint);

  select
    coalesce((select value::int from app_settings where key = 'max_users'), 30),
    coalesce((select value::boolean from app_settings where key = 'signup_open'), true)
  into v_max, v_open;

  if not v_open then
    raise exception 'SIGNUP_QUOTA_REACHED';
  end if;

  select used_signup_slots() into v_used;
  if v_used >= v_max then
    raise exception 'SIGNUP_QUOTA_REACHED';
  end if;

  return new;
end;
$$;

create trigger enforce_signup_quota
before insert on auth.users
for each row execute function enforce_signup_quota();

revoke all on function used_signup_slots() from public, anon, authenticated;
revoke all on function signup_status() from public, anon, authenticated;
revoke all on function enforce_signup_quota() from public, anon, authenticated;
grant execute on function used_signup_slots() to service_role;
grant execute on function signup_status() to service_role;
grant execute on function enforce_signup_quota() to service_role;
