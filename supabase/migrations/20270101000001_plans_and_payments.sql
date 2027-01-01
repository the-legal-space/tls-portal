-- Plans, extra credits and payments. Credits left are never stored: they are worked
-- out from this table and updates.credits, as in src/lib/credits.ts.

create table public.payments (
  -- Also the reference we give the payment company, so a payment can be matched once.
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id) on delete restrict,
  kind text not null check (kind in ('plan', 'credits')),
  plan_id text,
  -- 1 or 12 for a plan, 0 for extra credits.
  months smallint not null,
  -- For a plan, the credits for each month.
  credits integer not null check (credits > 0),
  amount_naira integer not null check (amount_naira > 0),
  status text not null default 'waiting' check (status in ('waiting', 'paid', 'failed')),
  started_by uuid not null references auth.users (id),
  -- Their own number for it, such as the Paystack transaction ID.
  provider text,
  provider_id text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  -- Lagos days. ends_on is the first day that is not paid for.
  starts_on date,
  ends_on date,
  unique (provider, provider_id),
  check ((status = 'paid') = (paid_at is not null)),
  check (
    (kind = 'plan' and plan_id is not null and months in (1, 12)
      and (status = 'paid') = (starts_on is not null and ends_on is not null))
    or (kind = 'credits' and plan_id is null and months = 0 and starts_on is null and ends_on is null)
  ),
  check (ends_on > starts_on)
);
create index payments_firm_id_idx on public.payments (firm_id, created_at desc);

-- A paid payment is a record of money. Nobody changes it, not even the server.
create function private.keep_paid() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'A paid payment cannot be changed';
end $$;
create trigger keep_paid before update or delete on public.payments
for each row when (old.status = 'paid') execute function private.keep_paid();
revoke execute on function private.keep_paid() from public;

alter table public.payments enable row level security;
revoke all on public.payments from anon, authenticated;
grant all on public.payments to service_role;
grant select on public.payments to authenticated;

-- Only admins see money, and only the server writes it.
create policy "admin reads own payments" on public.payments for select to authenticated
using (firm_id in (select private.my_admin_firm_ids()));

-- Posting now depends on the plan and the credits left, so only the server posts.
-- It must lock the firm's row, count the credits, then insert, all in one transaction.
revoke insert on public.updates from authenticated;
drop policy "lawyer posts updates" on public.updates;
