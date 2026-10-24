-- T8.1: pembatasan laju aplikasi (login, kode verifikasi, undangan).
-- Tabel internal; hanya service_role yang boleh membaca/menulis.
create table app_rate_limits (
  action text not null,
  key text not null,
  window_start timestamptz not null,
  count int not null,
  primary key (action, key)
);

alter table app_rate_limits enable row level security;

revoke all on table app_rate_limits from anon, authenticated;
grant select, insert, update, delete on table app_rate_limits to service_role;

-- Hitungan atomik per (action, key) dengan jendela tetap.
-- Mengembalikan true bila permintaan masih dalam batas.
create function check_rate_limit(
  p_action text,
  p_key text,
  p_limit int,
  p_window_seconds int
) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_count int;
begin
  if p_limit <= 0 or p_window_seconds <= 0 then
    return false;
  end if;

  insert into app_rate_limits (action, key, window_start, count)
  values (p_action, p_key, now(), 1)
  on conflict (action, key) do update
    set count = case
          when app_rate_limits.window_start <= now() - make_interval(secs => p_window_seconds)
            then 1
          else app_rate_limits.count + 1
        end,
        window_start = case
          when app_rate_limits.window_start <= now() - make_interval(secs => p_window_seconds)
            then now()
          else app_rate_limits.window_start
        end
  returning count into v_count;

  return v_count <= p_limit;
end;
$$;

revoke all on function check_rate_limit(text, text, int, int) from public, anon, authenticated;
grant execute on function check_rate_limit(text, text, int, int) to service_role;
