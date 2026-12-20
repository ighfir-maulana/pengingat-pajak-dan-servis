-- Uji keamanan migrasi 0012 (jalankan di database lokal, bukan produksi):
--   docker exec -i supabase_db_Pengingat_Pajak_Servis psql -U postgres -v ON_ERROR_STOP=1 < supabase/tests/security_0012.sql
-- Semua dibungkus transaksi dan di-rollback di akhir.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'a@test.local', '{"display_name":"Owner A"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'b@test.local', jsonb_build_object('display_name', repeat('x', 500))),
  ('00000000-0000-0000-0000-0000000000c1', 'c@test.local', '{}');

do $$ begin
  assert (select char_length(display_name) from profiles where id = '00000000-0000-0000-0000-0000000000b1') = 40,
    'display_name harus dipotong 40';
  assert (select display_name from profiles where id = '00000000-0000-0000-0000-0000000000c1') = 'c',
    'display_name default dari email';
end $$;

-- Owner A membuat garasi, B jadi member.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
create temp table g on commit drop as select create_garage('Garasi A') as id;
grant select on g to authenticated;
reset role;
insert into garage_members (garage_id, user_id, role)
  select id, '00000000-0000-0000-0000-0000000000b1', 'member' from g;
insert into garages (id, name, owner_id) values
  ('00000000-0000-0000-0000-00000000aaaa', 'Garasi B', '00000000-0000-0000-0000-0000000000b1');
insert into garage_members values
  ('00000000-0000-0000-0000-00000000aaaa', '00000000-0000-0000-0000-0000000000b1', 'owner', now());
insert into vehicles (id, garage_id, kind, label, plat_enc, plat_hash, tax_1y_due)
  select '00000000-0000-0000-0000-0000000000f1', id, 'mobil', 'Avanza', 'x', 'h1', '2027-01-01' from g;

-- 1. Owner tidak bisa mengubah owner_id.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
do $$ begin
  begin
    update garages set owner_id = '00000000-0000-0000-0000-0000000000c1';
    raise exception 'GAGAL: owner_id bisa diubah';
  exception when insufficient_privilege then null;
  end;
  update garages set name = 'Garasi A2' where id = (select id from g);
end $$;

-- 2. Member tidak bisa memindahkan kendaraan ke garasi lain.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
do $$ begin
  begin
    update vehicles set garage_id = '00000000-0000-0000-0000-00000000aaaa'
     where id = '00000000-0000-0000-0000-0000000000f1';
    raise exception 'GAGAL: garage_id bisa diubah';
  exception when raise_exception then
    if sqlerrm like 'GAGAL%' then raise; end if;
  end;
end $$;

-- 3. Insert tax_events dengan kolom palsu dipaksa nilai server.
insert into tax_events (vehicle_id, kind, old_due, new_due, source, actor_user_id, created_at)
values ('00000000-0000-0000-0000-0000000000f1', 'tax_1y', '2020-01-01', '2027-01-01', 'wa',
        '00000000-0000-0000-0000-0000000000a1', '2100-01-01');
reset role;
do $$ declare e record; begin
  select * into e from tax_events order by created_at desc limit 1;
  assert e.source = 'web', 'source harus web';
  assert e.actor_user_id = '00000000-0000-0000-0000-0000000000b1', 'actor harus pemanggil';
  assert e.created_at <= now(), 'created_at tidak boleh di masa depan';
end $$;

-- 4. Dikeluarkan: pengingat dibatalkan, undangan buatannya dicabut.
insert into reminders (user_id, vehicle_id, kind, offset_days, due_date, status)
values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000f1', 'tax_1y', 7, '2027-01-01', 'snoozed');
insert into invites (garage_id, token_hash, created_by, expires_at)
  select id, 'tok-a', '00000000-0000-0000-0000-0000000000a1', now() + interval '1 day' from g;

-- 5. Transfer ke B, lalu B mengeluarkan A; undangan A tidak bisa dipakai.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select transfer_ownership((select id from g), '00000000-0000-0000-0000-0000000000b1');
reset role;
do $$ begin
  assert (select owner_id from garages where id = (select id from g)) = '00000000-0000-0000-0000-0000000000b1';
  assert (select role from garage_members where garage_id = (select id from g) and user_id = '00000000-0000-0000-0000-0000000000b1') = 'owner';
  assert (select revoked_at from invites where token_hash = 'tok-a') is not null, 'undangan owner lama dicabut';
end $$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
do $$ begin
  begin
    perform transfer_ownership((select id from g), '00000000-0000-0000-0000-0000000000c1');
    raise exception 'GAGAL: bukan owner bisa transfer';
  exception when raise_exception then
    if sqlerrm like 'GAGAL%' then raise; end if;
  end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
delete from garage_members where garage_id = (select id from g) and user_id = '00000000-0000-0000-0000-0000000000a1';
reset role;

-- B dikeluarkan dari garasi lain? Uji pembatalan pengingat lewat penghapusan langsung.
delete from garage_members where garage_id = (select id from g) and user_id = '00000000-0000-0000-0000-0000000000b1';
do $$ begin
  assert (select status from reminders where user_id = '00000000-0000-0000-0000-0000000000b1') = 'cancelled',
    'pengingat anggota yang keluar harus dibatalkan';
end $$;

-- 6. consume_wa_verification.
insert into wa_verifications (user_id, code, expires_at, phone_hash, phone_enc)
values ('00000000-0000-0000-0000-0000000000c1', 'ABC234', now() + interval '10 min', 'hash-c', 'enc-c');
insert into wa_identities (jid, phone_hash) values ('old@lid', 'hash-c');
do $$ begin
  begin
    perform consume_wa_verification('ABC234', 'hash-lain', null);
    raise exception 'GAGAL: nomor lain diterima';
  exception when raise_exception then
    if sqlerrm <> 'wrong_number' then raise; end if;
  end;
end $$;
select * from consume_wa_verification('abc234', 'hash-c', 'new@lid');
do $$ begin
  assert (select wa_verified_at from profiles where id = '00000000-0000-0000-0000-0000000000c1') is not null;
  assert (select nomor_wa_hash from profiles where id = '00000000-0000-0000-0000-0000000000c1') = 'hash-c';
  assert not exists (select 1 from wa_identities where jid = 'old@lid'), 'LID lama dihapus';
  assert exists (select 1 from wa_identities where jid = 'new@lid');
end $$;

-- 7. authenticated tidak boleh memanggil consume_wa_verification.
set local role authenticated;
do $$ begin
  begin
    perform consume_wa_verification('X', 'y', null);
    raise exception 'GAGAL: authenticated bisa memanggil';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

select 'SEMUA UJI KEAMANAN 0012 LULUS' as hasil;
rollback;
