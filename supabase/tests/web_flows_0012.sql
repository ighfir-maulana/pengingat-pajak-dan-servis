-- Fitur web tetap berjalan setelah 0012 (tandai lunas/servis lalu batalkan).
begin;
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'a@test.local', '{"display_name":"A"}');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
create temp table g on commit drop as select create_garage('G') as id;
insert into vehicles (id, garage_id, kind, label, plat_enc, plat_hash, tax_1y_due)
  select '00000000-0000-0000-0000-0000000000f1', id, 'mobil', 'Av', 'x', 'h', '2027-01-01' from g;
select mark_vehicle_paid('00000000-0000-0000-0000-0000000000f1', (select id from g), '2028-01-01', null,
  '[{"kind":"tax_1y","old_due":"2027-01-01","new_due":"2028-01-01"}]'::jsonb);
select undo_vehicle_paid((select id from tax_events order by created_at desc limit 1));
insert into service_items (id, vehicle_id, name, interval_months, last_done, next_due)
  values ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000f1', 'Oli', 3, '2026-09-01', '2026-12-01');
select mark_service_done('00000000-0000-0000-0000-0000000000e1', '2026-12-20', '2027-03-20');
select undo_service_done((select id from service_logs order by created_at desc limit 1));
reset role;
do $$ begin
  assert (select tax_1y_due from vehicles) = '2027-01-01', 'undo pajak';
  assert (select next_due from service_items) = '2026-12-01', 'undo servis';
  assert (select created_by from vehicles) = '00000000-0000-0000-0000-0000000000a1';
end $$;
select 'ALUR WEB LULUS' as hasil;
rollback;
