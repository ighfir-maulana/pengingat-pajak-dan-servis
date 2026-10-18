-- 0003_engine.sql
-- Tabel mesin pengingat + claim_outbox. RLS aktif tanpa kebijakan; hanya
-- service_role (cron dan worker) yang punya akses. Lihat ARCHITECTURE.md §5-6.

create table reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id) on delete cascade,
  kind text not null check (kind in ('tax_1y','stnk_5y','service')),
  offset_days int not null,
  due_date date not null,
  status text not null default 'pending'
    check (status in ('pending','queued','sent','done','snoozed','cancelled')),
  snoozed_until date,
  created_at timestamptz not null default now(),
  unique (user_id, vehicle_id, kind, offset_days, due_date)
);

create table message_outbox (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references profiles(id) on delete cascade,
  channel text not null check (channel in ('whatsapp','email')),
  kind text not null check (kind in ('reminder','system')),
  payload_enc text not null,            -- JSON terenkripsi: {text, subject?, items:[{n, reminder_id}], email?:{subject, text}}
  status text not null default 'pending'
    check (status in ('pending','sending','sent','failed','dead')),
  attempt int not null default 0,
  next_attempt_at timestamptz not null default now(),
  dedupe_key text not null unique,
  wa_message_id text,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index outbox_pick on message_outbox (status, channel, next_attempt_at);

create table inbound_messages (
  id uuid primary key default gen_random_uuid(),
  wa_message_id text not null unique,
  sender_hash text not null,
  text_enc text,
  quoted_wa_message_id text,
  result text,
  received_at timestamptz not null default now()
);

create table baileys_auth (
  id text primary key,                  -- 'creds' atau '{type}:{keyId}'
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table wa_identities (            -- pemetaan LID ke nomor (lihat bagian 12)
  jid text primary key,
  phone_hash text not null,
  updated_at timestamptz not null default now()
);

-- ambil satu baris outbox dengan aman (dipanggil worker)
create function claim_outbox(p_channel text)
returns setof message_outbox language sql security definer set search_path = public as $$
  update message_outbox
     set status = 'sending', attempt = attempt + 1
   where id = (
     select id from message_outbox
      where status = 'pending' and channel = p_channel and next_attempt_at <= now()
      order by next_attempt_at, created_at
      limit 1 for update skip locked)
   returning *;
$$;
revoke execute on function claim_outbox(text) from public, anon, authenticated;
grant execute on function claim_outbox(text) to service_role;

-- ============================================================
-- RLS aktif tanpa kebijakan (hanya service_role)
-- ============================================================
alter table reminders enable row level security;
alter table message_outbox enable row level security;
alter table inbound_messages enable row level security;
alter table baileys_auth enable row level security;
alter table wa_identities enable row level security;

-- Tabel internal tidak di-GRANT ke anon maupun authenticated (ARCHITECTURE §6).
-- Cabut juga sisa default grant Supabase (TRUNCATE/REFERENCES/TRIGGER).
revoke all on wa_verifications, reminders, message_outbox, inbound_messages,
  baileys_auth, wa_identities from anon, authenticated;

-- ============================================================
-- GRANT hanya untuk service_role (ARCHITECTURE.md bagian 6)
-- ============================================================
grant select, insert, update, delete on all tables in schema public to service_role;
-- claim_outbox sudah di-grant ke service_role (lihat bagian 5)
