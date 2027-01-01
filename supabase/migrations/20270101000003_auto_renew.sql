-- Auto renew. An admin turns it on when they pay, and the same card is charged when the plan ends.

alter table public.payments
  add column auto_renew boolean not null default false,
  -- Set when auto renew made the payment: the day the plan before it ends.
  add column auto_for date,
  add constraint auto_is_for_plans check (kind = 'plan' or (auto_for is null and not auto_renew)),
  -- One try for each end day, so a firm is never charged twice.
  add constraint one_auto_renew unique (firm_id, auto_for);

-- What the admin agreed to. No row means it is off. When the person who turned it on is
-- removed from the firm, the server deletes the row, because it is their card.
create table public.auto_renewals (
  firm_id uuid primary key references public.firms (id) on delete cascade,
  plan_id text not null,
  months smallint not null check (months in (1, 12)),
  credits integer not null check (credits > 0),
  amount_naira integer not null check (amount_naira > 0),
  turned_on_by uuid not null references auth.users (id),
  turned_on_at timestamptz not null default now(),
  -- The payment company's code for the saved card. Never the card number. Only the server reads it.
  card_code text
);
alter table public.auto_renewals enable row level security;
revoke all on public.auto_renewals from anon, authenticated;
grant all on public.auto_renewals to service_role;
grant select (firm_id, plan_id, months, credits, amount_naira, turned_on_by, turned_on_at) on public.auto_renewals to authenticated;
create policy "admin reads own auto renew" on public.auto_renewals for select to authenticated
using (firm_id in (select private.my_admin_firm_ids()));
