-- TLS Portal: tables and security rules.
--
-- How access works
--   Lawyers   see rows for firms they belong to (firm_members).
--   Clients   see rows for cases they are linked to (case_clients). They are
--             matched by the phone number they proved they own at login.
--   anon      has no access to anything.
--   service_role (server only) bypasses these rules. Use it only for sending
--             messages, writing the activity log and making file links.

create schema if not exists private;

-- ---------------------------------------------------------------- tables

create table public.firms (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  logo_path text,
  colour text not null default '#1A56DB' check (colour ~ '^#[0-9A-Fa-f]{6}$'),
  -- A lawyer who works alone is a firm of one.
  kind text not null default 'firm' check (kind in ('firm', 'solo')),
  -- Nobody in the firm can use the portal until our staff approve it.
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now()
);

-- What the firm told us and how we checked it. Server only: clients can read
-- their firm's row above, so none of this may live there.
create table public.firm_records (
  firm_id uuid primary key references public.firms (id) on delete cascade,
  contact_name text not null,
  contact_email text not null,
  contact_phone text not null,
  cac_number text,
  enrolment_number text not null,
  checks_done text[] not null default '{}',
  decided_by uuid references auth.users (id),
  decided_at timestamptz,
  decline_reason text,
  -- When the admin last confirmed that everyone on the team still works there.
  team_checked_at timestamptz not null default now()
);

-- Our own staff. They approve firms. This gives no access to any case.
create table public.platform_staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.firm_members (
  firm_id uuid not null references public.firms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  full_name text not null,
  role text not null default 'lawyer' check (role in ('admin', 'lawyer')),
  -- Someone who leaves is marked removed, so their name stays on past updates.
  status text not null default 'active' check (status in ('active', 'paused', 'removed')),
  last_login_at timestamptz,
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (firm_id, user_id)
);
create index firm_members_user_id_idx on public.firm_members (user_id);

-- The only way into a firm. Works once, for one email, until it expires.
create table public.firm_invites (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id) on delete cascade,
  email text not null check (email = lower(email)),
  role text not null default 'lawyer' check (role in ('admin', 'lawyer')),
  -- Only a hash is kept, so a leaked database cannot be used to join a firm.
  token_hash text not null unique,
  invited_by uuid not null references auth.users (id),
  expires_at timestamptz not null default now() + interval '3 days',
  used_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index firm_invites_one_open
  on public.firm_invites (firm_id, email) where used_at is null and cancelled_at is null;

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  phone text not null check (phone ~ '^\+234[0-9]{10}$'),
  -- When the client agreed to get WhatsApp messages.
  consented_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (firm_id, phone),
  unique (id, firm_id)
);
create index clients_phone_idx on public.clients (phone);

create table public.cases (
  -- Random, so it is safe to use in the link we send.
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  status text not null default 'active' check (status in ('active', 'on_hold', 'concluded')),
  next_court_date date,
  created_at timestamptz not null default now(),
  unique (id, firm_id)
);
create index cases_firm_id_idx on public.cases (firm_id);

-- The two part foreign keys below make it impossible to link rows from two
-- different firms, even for server code that bypasses the security rules.

create table public.case_clients (
  case_id uuid not null,
  client_id uuid not null,
  firm_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (case_id, client_id),
  foreign key (case_id, firm_id) references public.cases (id, firm_id) on delete cascade,
  foreign key (client_id, firm_id) references public.clients (id, firm_id) on delete cascade
);
create index case_clients_client_id_idx on public.case_clients (client_id);
create index case_clients_firm_id_idx on public.case_clients (firm_id);

create table public.updates (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null,
  case_id uuid not null,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  posted_by uuid not null references auth.users (id),
  -- What it cost the firm: more with a voice note. Only the server can set it.
  credits smallint not null default 1 check (credits > 0),
  created_at timestamptz not null default now(),
  -- Set by the trigger below when the words change.
  edited_at timestamptz,
  -- Only when this update set a court date, with the date the case had before. Lets the
  -- server put the old date back if the update is removed.
  court_date date,
  court_date_before date,
  -- Hidden from the client, kept as the firm's record. Set by the server only, which also
  -- cancels the waiting message and puts the court date back.
  removed_at timestamptz,
  removed_by uuid references auth.users (id),
  check ((removed_at is null) = (removed_by is null)),
  unique (id, firm_id),
  unique (id, case_id),
  foreign key (case_id, firm_id) references public.cases (id, firm_id) on delete cascade
);
create index updates_case_id_idx on public.updates (case_id, created_at desc);
-- Also used for the monthly count per firm.
create index updates_firm_id_idx on public.updates (firm_id, created_at);

-- The words before each change, so a firm can always show what the client was told.
create table public.update_edits (
  id bigint generated always as identity primary key,
  firm_id uuid not null,
  update_id uuid not null,
  body text not null,
  -- Empty when the server made the change.
  edited_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  foreign key (update_id, firm_id) references public.updates (id, firm_id) on delete cascade
);
create index update_edits_update_id_idx on public.update_edits (update_id);
create index update_edits_firm_id_idx on public.update_edits (firm_id);

create function private.keep_old_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.update_edits (firm_id, update_id, body, edited_by)
  values (old.firm_id, old.id, old.body, (select auth.uid()));
  new.edited_at := now();
  return new;
end $$;
create trigger keep_old_update before update of body on public.updates
for each row when (old.body is distinct from new.body) execute function private.keep_old_update();

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null,
  case_id uuid not null,
  -- The update it was sent with, if any. Must be an update on the same case.
  update_id uuid,
  name text not null check (char_length(name) between 1 and 200),
  -- Always firm_id/case_id/random name.
  file_path text not null unique,
  uploaded_by uuid not null references auth.users (id),
  created_at timestamptz not null default now(),
  foreign key (case_id, firm_id) references public.cases (id, firm_id) on delete cascade,
  foreign key (update_id, case_id) references public.updates (id, case_id) on delete set null (update_id),
  check (starts_with(file_path, firm_id::text || '/' || case_id::text || '/'))
);
create index documents_case_id_idx on public.documents (case_id);
create index documents_update_id_idx on public.documents (update_id);
create index documents_firm_id_idx on public.documents (firm_id);

-- One recording on an update, up to 5 minutes. Written by the server only, which
-- also sets updates.credits in the same step.
create table public.voice_notes (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null,
  case_id uuid not null,
  update_id uuid not null unique,
  seconds smallint not null check (seconds between 1 and 300),
  -- Always firm_id/case_id/random name.
  file_path text not null unique,
  created_at timestamptz not null default now(),
  -- The file is removed and this row stays.
  deleted_at timestamptz,
  foreign key (case_id, firm_id) references public.cases (id, firm_id) on delete cascade,
  foreign key (update_id, case_id) references public.updates (id, case_id) on delete cascade,
  check (starts_with(file_path, firm_id::text || '/' || case_id::text || '/'))
);
create index voice_notes_case_id_idx on public.voice_notes (case_id);
create index voice_notes_firm_id_idx on public.voice_notes (firm_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null,
  client_id uuid not null,
  type text not null check (type in ('new_update', 'court_reminder')),
  channel text not null check (channel in ('whatsapp', 'sms')),
  status text not null default 'queued'
    check (status in ('queued', 'sent', 'delivered', 'failed', 'cancelled')),
  update_id uuid,
  case_id uuid,
  court_date date,
  -- 3 or 1. Only for court reminders.
  days_before smallint,
  send_at timestamptz not null default now(),
  provider_id text,
  error text,
  created_at timestamptz not null default now(),
  foreign key (client_id, firm_id) references public.clients (id, firm_id) on delete cascade,
  foreign key (update_id, firm_id) references public.updates (id, firm_id) on delete cascade,
  foreign key (case_id, firm_id) references public.cases (id, firm_id) on delete cascade,
  check (
    (type = 'new_update' and update_id is not null)
    or (type = 'court_reminder' and case_id is not null
        and court_date is not null and days_before in (1, 3))
  )
);
-- Never send the same message twice. A retry reuses the same row.
create unique index messages_one_per_update
  on public.messages (update_id, client_id, channel) where type = 'new_update';
create unique index messages_one_per_reminder
  on public.messages (case_id, client_id, court_date, days_before, channel)
  where type = 'court_reminder' and status <> 'cancelled';
create index messages_firm_id_idx on public.messages (firm_id);
create index messages_client_id_idx on public.messages (client_id);
create index messages_to_send_idx on public.messages (send_at) where status = 'queued';

-- Which notifications a lawyer has read. The notifications themselves are worked
-- out from the cases, so nothing about a case is kept here.
create table public.notices_read (
  firm_id uuid not null,
  user_id uuid not null,
  key text not null check (char_length(key) <= 200),
  read_at timestamptz not null default now(),
  primary key (firm_id, user_id, key),
  foreign key (firm_id, user_id) references public.firm_members (firm_id, user_id) on delete cascade
);

create table public.activity_log (
  id bigint generated always as identity primary key,
  firm_id uuid not null references public.firms (id) on delete cascade,
  actor_id uuid,
  actor_type text not null check (actor_type in ('lawyer', 'client', 'system')),
  action text not null,
  -- Plain ids on purpose: the log must survive when the item is deleted.
  case_id uuid,
  document_id uuid,
  voice_note_id uuid,
  created_at timestamptz not null default now()
);
create index activity_log_firm_id_idx on public.activity_log (firm_id, created_at desc);

-- --------------------------------------------- who is asking (helpers)
-- These live in a private schema so they cannot be called over the API.

create function private.my_firm_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select m.firm_id from public.firm_members m
  join public.firms f on f.id = m.firm_id
  where m.user_id = (select auth.uid()) and m.status = 'active' and f.status = 'approved'
$$;

create function private.my_admin_firm_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select m.firm_id from public.firm_members m
  where m.role = 'admin' and m.user_id = (select auth.uid())
    and m.firm_id in (select private.my_firm_ids())
$$;

-- Supabase stores phone numbers without the plus sign.
create function private.my_client_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select c.id
  from auth.users u
  join public.clients c on c.phone = '+' || ltrim(u.phone, '+')
  where u.id = (select auth.uid()) and u.phone_confirmed_at is not null
$$;

create function private.my_client_case_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select cc.case_id from public.case_clients cc
  where cc.client_id in (select private.my_client_ids())
$$;

-- Without the ones the firm removed. Files and voice notes follow their update.
create function private.my_client_update_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select u.id from public.updates u
  where u.removed_at is null and u.case_id in (select private.my_client_case_ids())
$$;

create function private.my_client_firm_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select c.firm_id from public.clients c
  where c.id in (select private.my_client_ids())
$$;

revoke execute on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on all functions in schema private to authenticated;

-- ------------------------------------------------- lock, then open up

alter table public.firms enable row level security;
alter table public.firm_records enable row level security;
alter table public.platform_staff enable row level security;
alter table public.firm_members enable row level security;
alter table public.firm_invites enable row level security;
alter table public.clients enable row level security;
alter table public.cases enable row level security;
alter table public.case_clients enable row level security;
alter table public.updates enable row level security;
alter table public.update_edits enable row level security;
alter table public.documents enable row level security;
alter table public.voice_notes enable row level security;
alter table public.messages enable row level security;
alter table public.notices_read enable row level security;
alter table public.activity_log enable row level security;

revoke all on
  public.firms, public.firm_members, public.clients, public.cases,
  public.case_clients, public.updates, public.documents, public.messages,
  public.voice_notes, public.notices_read, public.update_edits, public.activity_log, public.firm_records, public.platform_staff, public.firm_invites
from anon, authenticated;

grant all on
  public.firms, public.firm_members, public.clients, public.cases,
  public.case_clients, public.updates, public.documents, public.messages,
  public.voice_notes, public.notices_read, public.update_edits, public.activity_log, public.firm_records, public.platform_staff, public.firm_invites
to service_role;

grant select on
  public.firms, public.firm_members, public.clients, public.cases,
  public.case_clients, public.updates, public.documents, public.messages,
  public.voice_notes, public.notices_read, public.update_edits, public.activity_log
to authenticated;

-- Everything except the token hash.
grant select (id, firm_id, email, role, invited_by, expires_at, used_at, cancelled_at, created_at)
on public.firm_invites to authenticated;

-- Only these columns can change. firm_id can never be edited.
-- Not the firm's name: our staff approved that name, and clients trust it.
grant update (logo_path, colour) on public.firms to authenticated;
grant insert (firm_id, user_id, key), delete on public.notices_read to authenticated;
grant insert, update (name, phone, consented_at) on public.clients to authenticated;
grant insert, update (title, status, next_court_date) on public.cases to authenticated;
grant insert, delete on public.case_clients to authenticated;
-- Not credits, so a voice note can never be made to look cheap.
grant insert (id, firm_id, case_id, body, posted_by), update (body) on public.updates to authenticated;
grant insert, delete on public.documents to authenticated;
-- firm_members, firm_invites, voice_notes, messages and activity_log are written by the server
-- only. firm_records and platform_staff cannot even be read outside the server.

-- -------------------------------------------------------------- rules

create policy "read own firm" on public.firms for select to authenticated
using (
  id in (select private.my_firm_ids())
  or id in (select private.my_client_firm_ids())
);
create policy "admin edits own firm" on public.firms for update to authenticated
using (id in (select private.my_admin_firm_ids()))
with check (id in (select private.my_admin_firm_ids()));

create policy "lawyer reads own firm members" on public.firm_members
for select to authenticated
using (firm_id in (select private.my_firm_ids()));

create policy "own read notifications" on public.notices_read for all to authenticated
using (user_id = (select auth.uid()) and firm_id in (select private.my_firm_ids()))
with check (user_id = (select auth.uid()) and firm_id in (select private.my_firm_ids()));

create policy "admin reads own invites" on public.firm_invites
for select to authenticated
using (firm_id in (select private.my_admin_firm_ids()));

create policy "read clients" on public.clients for select to authenticated
using (
  firm_id in (select private.my_firm_ids())
  or id in (select private.my_client_ids())
);
create policy "lawyer adds clients" on public.clients for insert to authenticated
with check (firm_id in (select private.my_firm_ids()));
create policy "lawyer edits clients" on public.clients for update to authenticated
using (firm_id in (select private.my_firm_ids()))
with check (firm_id in (select private.my_firm_ids()));

create policy "read cases" on public.cases for select to authenticated
using (
  firm_id in (select private.my_firm_ids())
  or id in (select private.my_client_case_ids())
);
create policy "lawyer adds cases" on public.cases for insert to authenticated
with check (firm_id in (select private.my_firm_ids()));
create policy "lawyer edits cases" on public.cases for update to authenticated
using (firm_id in (select private.my_firm_ids()))
with check (firm_id in (select private.my_firm_ids()));

-- A client sees only their own link, never who else is on the case.
create policy "read case links" on public.case_clients for select to authenticated
using (
  firm_id in (select private.my_firm_ids())
  or client_id in (select private.my_client_ids())
);
create policy "lawyer links clients" on public.case_clients for insert to authenticated
with check (firm_id in (select private.my_firm_ids()));
create policy "lawyer unlinks clients" on public.case_clients for delete to authenticated
using (firm_id in (select private.my_firm_ids()));

create policy "read updates" on public.updates for select to authenticated
using (
  firm_id in (select private.my_firm_ids())
  or id in (select private.my_client_update_ids())
);
create policy "lawyer posts updates" on public.updates for insert to authenticated
with check (
  firm_id in (select private.my_firm_ids())
  and posted_by = (select auth.uid())
);

-- The lawyer who posted it, or an admin. Only the words can change.
create policy "poster or admin edits updates" on public.updates for update to authenticated
using (
  removed_at is null
  and (
    (posted_by = (select auth.uid()) and firm_id in (select private.my_firm_ids()))
    or firm_id in (select private.my_admin_firm_ids())
  )
)
with check (firm_id in (select private.my_firm_ids()));

-- Never clients.
create policy "lawyer reads old words" on public.update_edits for select to authenticated
using (firm_id in (select private.my_firm_ids()));

create policy "read documents" on public.documents for select to authenticated
using (
  firm_id in (select private.my_firm_ids())
  or (
    case_id in (select private.my_client_case_ids())
    and (update_id is null or update_id in (select private.my_client_update_ids()))
  )
);
create policy "lawyer adds documents" on public.documents for insert to authenticated
with check (
  firm_id in (select private.my_firm_ids())
  and uploaded_by = (select auth.uid())
);
-- Not the files of a removed update. Those are the firm's record.
create policy "lawyer removes documents" on public.documents for delete to authenticated
using (
  firm_id in (select private.my_firm_ids())
  and not exists (select 1 from public.updates u where u.id = update_id and u.removed_at is not null)
);

create policy "read voice notes" on public.voice_notes for select to authenticated
using (
  firm_id in (select private.my_firm_ids())
  or update_id in (select private.my_client_update_ids())
);

create policy "lawyer reads message status" on public.messages
for select to authenticated
using (firm_id in (select private.my_firm_ids()));

create policy "admin reads activity log" on public.activity_log
for select to authenticated
using (firm_id in (select private.my_admin_firm_ids()));

-- -------------------------------------------------------------- files
-- Private buckets with no rules on purpose, so nobody can open a file directly.
-- The server checks access, writes the activity log, then makes a short link.
insert into storage.buckets (id, name, public)
values
  ('case-documents', 'case-documents', false),
  ('voice-notes', 'voice-notes', false);
