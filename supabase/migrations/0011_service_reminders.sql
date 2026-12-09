-- 0011_service_reminders.sql
-- Pengingat servis rutin (PRD 6.10): item servis per kendaraan, riwayat servis,
-- dan penautan pengingat ke item servis. Waktu (bulan) saja, tanpa kilometer.

create table service_items (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references vehicles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  interval_months int not null check (interval_months between 1 and 120),
  last_done date not null,
  next_due date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index service_items_vehicle_name
  on service_items (vehicle_id, lower(name));

create table service_logs (
  id uuid primary key default gen_random_uuid(),
  service_item_id uuid not null references service_items(id) on delete cascade,
  old_last_done date not null,
  old_next_due date not null,
  new_last_done date not null,
  new_next_due date not null,
  source text not null check (source in ('web','wa')),
  actor_user_id uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  undone_at timestamptz
);
create index service_logs_item on service_logs (service_item_id, created_at desc);

alter table service_items enable row level security;
alter table service_logs enable row level security;

create policy service_items_select_member on service_items
  for select to authenticated
  using (exists (select 1 from vehicles v
                  where v.id = service_items.vehicle_id
                    and is_garage_member(v.garage_id)));
create policy service_items_insert_member on service_items
  for insert to authenticated
  with check (exists (select 1 from vehicles v
                       where v.id = service_items.vehicle_id
                         and is_garage_member(v.garage_id)));
create policy service_items_update_member on service_items
  for update to authenticated
  using (exists (select 1 from vehicles v
                  where v.id = service_items.vehicle_id
                    and is_garage_member(v.garage_id)))
  with check (exists (select 1 from vehicles v
                       where v.id = service_items.vehicle_id
                         and is_garage_member(v.garage_id)));
create policy service_items_delete_member on service_items
  for delete to authenticated
  using (exists (select 1 from vehicles v
                  where v.id = service_items.vehicle_id
                    and is_garage_member(v.garage_id)));

create policy service_logs_select_member on service_logs
  for select to authenticated
  using (exists (select 1 from service_items s
                   join vehicles v on v.id = s.vehicle_id
                  where s.id = service_logs.service_item_id
                    and is_garage_member(v.garage_id)));
create policy service_logs_insert_member on service_logs
  for insert to authenticated
  with check (exists (select 1 from service_items s
                        join vehicles v on v.id = s.vehicle_id
                       where s.id = service_logs.service_item_id
                         and is_garage_member(v.garage_id)));

grant select, insert, update, delete on service_items to authenticated;
grant select, insert on service_logs to authenticated;
grant select, insert, update, delete on service_items, service_logs to service_role;

-- Pengingat servis menunjuk item servis. Satu kendaraan bisa punya beberapa
-- item dengan tanggal sama, jadi service_item_id ikut kunci unik
-- (NULLS NOT DISTINCT agar pengingat pajak/STNK tetap unik seperti semula).
alter table reminders
  add column service_item_id uuid references service_items(id) on delete cascade;
alter table reminders
  drop constraint reminders_user_id_vehicle_id_kind_offset_days_due_date_key;
alter table reminders
  add constraint reminders_unique_target
  unique nulls not distinct
  (user_id, vehicle_id, kind, offset_days, due_date, service_item_id);

-- Tandai servis selesai: item dan riwayat dalam satu transaksi (security invoker).
create function mark_service_done(
  p_item_id uuid,
  p_new_last_done date,
  p_new_next_due date
) returns int
language plpgsql security invoker set search_path = public as $$
declare
  it service_items%rowtype;
begin
  select * into it from service_items where id = p_item_id for update;
  if not found then
    return 0;
  end if;

  update service_items
     set last_done = p_new_last_done,
         next_due = p_new_next_due,
         updated_at = now()
   where id = p_item_id;

  insert into service_logs
    (service_item_id, old_last_done, old_next_due,
     new_last_done, new_next_due, source, actor_user_id)
  values
    (p_item_id, it.last_done, it.next_due,
     p_new_last_done, p_new_next_due, 'web', auth.uid());

  return 1;
end;
$$;

-- Urungkan servis terakhir dari web. Security definer karena pengguna tidak
-- punya hak update pada service_logs; keanggotaan diperiksa di sini.
create function undo_service_done(p_log_id uuid) returns int
language plpgsql security definer set search_path = public as $$
declare
  lg service_logs%rowtype;
  it service_items%rowtype;
  veh vehicles%rowtype;
begin
  select * into lg from service_logs where id = p_log_id;
  if not found then
    raise exception 'not_found';
  end if;

  select * into it from service_items where id = lg.service_item_id;
  select * into veh from vehicles where id = it.vehicle_id;
  if not found or not is_garage_member(veh.garage_id) then
    raise exception 'not_found';
  end if;

  if lg.undone_at is not null then
    raise exception 'not_undoable';
  end if;

  if exists (
    select 1 from service_logs
     where service_item_id = lg.service_item_id
       and undone_at is null
       and created_at > lg.created_at
  ) then
    raise exception 'not_latest';
  end if;

  if it.last_done <> lg.new_last_done or it.next_due <> lg.new_next_due then
    raise exception 'not_undoable';
  end if;

  update service_items
     set last_done = lg.old_last_done,
         next_due = lg.old_next_due,
         updated_at = now()
   where id = it.id;

  update reminders set status = 'sent'
   where service_item_id = it.id
     and due_date = lg.old_next_due
     and status = 'done';

  update service_logs set undone_at = now() where id = lg.id;
  return 1;
end;
$$;

revoke execute on function mark_service_done(uuid, date, date) from public, anon;
grant execute on function mark_service_done(uuid, date, date) to authenticated;
revoke execute on function undo_service_done(uuid) from public, anon;
grant execute on function undo_service_done(uuid) to authenticated;
