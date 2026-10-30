-- P3: riwayat perubahan boleh dimulai dari tanggal kosong (STNK baru diisi).
alter table tax_events alter column old_due drop not null;

-- P3: satu transaksi untuk memperbarui kendaraan dan mencatat tax_events,
-- agar perubahan tanggal tidak pernah tersimpan tanpa riwayatnya.
-- Security invoker: RLS kendaraan/tax_events tetap berlaku untuk pengguna.
create function update_vehicle_with_events(
  p_vehicle_id uuid,
  p_garage_id uuid,
  p_kind text,
  p_label text,
  p_owner_name_enc text,
  p_tax_1y_due date,
  p_stnk_5y_due date,
  p_plat_enc text,
  p_plat_hash text,
  p_events jsonb
) returns int
language plpgsql security invoker set search_path = public as $$
declare
  affected int;
begin
  update vehicles
     set kind = p_kind,
         label = p_label,
         owner_name_enc = p_owner_name_enc,
         tax_1y_due = p_tax_1y_due,
         stnk_5y_due = p_stnk_5y_due,
         plat_enc = coalesce(p_plat_enc, plat_enc),
         plat_hash = coalesce(p_plat_hash, plat_hash),
         updated_at = now()
   where id = p_vehicle_id
     and garage_id = p_garage_id;

  get diagnostics affected = row_count;
  if affected = 0 then
    return 0;
  end if;

  insert into tax_events
    (vehicle_id, kind, old_due, new_due, source, actor_user_id)
  select p_vehicle_id,
         e->>'kind',
         nullif(e->>'old_due', '')::date,
         (e->>'new_due')::date,
         'web',
         auth.uid()
    from jsonb_array_elements(p_events) as e;

  return affected;
end;
$$;

revoke execute on function
  update_vehicle_with_events(uuid, uuid, text, text, text, date, date, text, text, jsonb)
  from public, anon;
grant execute on function
  update_vehicle_with_events(uuid, uuid, text, text, text, date, date, text, text, jsonb)
  to authenticated;

-- P3: versi ringkas untuk "tandai dibayar" (hanya tanggal + riwayat).
create function mark_vehicle_paid(
  p_vehicle_id uuid,
  p_garage_id uuid,
  p_tax_1y_due date,
  p_stnk_5y_due date,
  p_events jsonb
) returns int
language plpgsql security invoker set search_path = public as $$
declare
  affected int;
begin
  update vehicles
     set tax_1y_due = coalesce(p_tax_1y_due, tax_1y_due),
         stnk_5y_due = coalesce(p_stnk_5y_due, stnk_5y_due),
         updated_at = now()
   where id = p_vehicle_id
     and garage_id = p_garage_id;

  get diagnostics affected = row_count;
  if affected = 0 then
    return 0;
  end if;

  insert into tax_events
    (vehicle_id, kind, old_due, new_due, source, actor_user_id)
  select p_vehicle_id,
         e->>'kind',
         nullif(e->>'old_due', '')::date,
         (e->>'new_due')::date,
         'web',
         auth.uid()
    from jsonb_array_elements(p_events) as e;

  return affected;
end;
$$;

revoke execute on function
  mark_vehicle_paid(uuid, uuid, date, date, jsonb) from public, anon;
grant execute on function
  mark_vehicle_paid(uuid, uuid, date, date, jsonb) to authenticated;
