-- No court reminders. Too many messages cost money and get ignored, so a client gets one
-- message for each update, and it says when there is a new court date.

delete from public.messages where type = 'court_reminder';
drop index public.messages_one_per_reminder;
alter table public.messages
  drop constraint messages_type_check,
  drop constraint messages_check,
  drop column court_date,
  drop column days_before,
  add constraint messages_type_check check (type = 'new_update' and update_id is not null),
  -- Picks the template that says there is a court date. The date itself is never sent.
  add column has_court_date boolean not null default false;
