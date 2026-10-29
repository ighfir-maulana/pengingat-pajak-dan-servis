-- P2: waktu klaim outbox agar worker hanya memulihkan baris 'sending' yang
-- yatim (lebih dari 10 menit), sesuai ARCHITECTURE.md bagian 9.2.
alter table message_outbox add column claimed_at timestamptz;

create or replace function claim_outbox(p_channel text)
returns setof message_outbox language sql security definer set search_path = public as $$
  update message_outbox
     set status = 'sending', attempt = attempt + 1, claimed_at = now()
   where id = (
     select id from message_outbox
      where status = 'pending' and channel = p_channel and next_attempt_at <= now()
      order by next_attempt_at, created_at
      limit 1 for update skip locked)
   returning *;
$$;
revoke execute on function claim_outbox(text) from public, anon, authenticated;
grant execute on function claim_outbox(text) to service_role;
