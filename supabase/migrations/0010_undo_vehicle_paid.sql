-- Urungkan perubahan jatuh tempo dari web (mis. salah tekan "sudah dibayar").
-- Security definer karena pengguna hanya punya select/insert pada tax_events;
-- keanggotaan garasi diperiksa di dalam fungsi.
create function undo_vehicle_paid(p_event_id uuid) returns int
language plpgsql security definer set search_path = public as $$
declare
  ev tax_events%rowtype;
  veh vehicles%rowtype;
  batch_ids uuid[];
  r record;
begin
  select * into ev from tax_events where id = p_event_id;
  if not found then
    raise exception 'not_found';
  end if;

  select * into veh from vehicles where id = ev.vehicle_id;
  if not found or not is_garage_member(veh.garage_id) then
    raise exception 'not_found';
  end if;

  if ev.undone_at is not null or ev.old_due is null then
    raise exception 'not_undoable';
  end if;

  -- Hanya perubahan paling baru yang boleh diurungkan.
  if exists (
    select 1 from tax_events
     where vehicle_id = ev.vehicle_id
       and undone_at is null
       and created_at > ev.created_at
  ) then
    raise exception 'not_latest';
  end if;

  -- Satu aksi dapat menghasilkan dua event (created_at identik).
  select array_agg(id) into batch_ids
    from tax_events
   where vehicle_id = ev.vehicle_id
     and created_at = ev.created_at
     and undone_at is null;

  for r in select * from tax_events where id = any(batch_ids) loop
    if r.old_due is null
       or (r.kind = 'tax_1y' and veh.tax_1y_due <> r.new_due)
       or (r.kind = 'stnk_5y' and veh.stnk_5y_due is distinct from r.new_due) then
      raise exception 'not_undoable';
    end if;
  end loop;

  for r in select * from tax_events where id = any(batch_ids) loop
    if r.kind = 'tax_1y' then
      update vehicles set tax_1y_due = r.old_due, updated_at = now()
       where id = veh.id;
    else
      update vehicles set stnk_5y_due = r.old_due, updated_at = now()
       where id = veh.id;
    end if;

    update reminders set status = 'sent'
     where vehicle_id = veh.id
       and kind = r.kind
       and due_date = r.old_due
       and status = 'done';
  end loop;

  update tax_events set undone_at = now() where id = any(batch_ids);

  return coalesce(array_length(batch_ids, 1), 0);
end;
$$;

revoke execute on function undo_vehicle_paid(uuid) from public, anon;
grant execute on function undo_vehicle_paid(uuid) to authenticated;
