-- When a firm agreed to the Terms at sign up, and which Terms: the day they started.
alter table public.firm_records
  add column terms_agreed_at timestamptz,
  add column terms_from date,
  add constraint terms_both check ((terms_agreed_at is null) = (terms_from is null));
