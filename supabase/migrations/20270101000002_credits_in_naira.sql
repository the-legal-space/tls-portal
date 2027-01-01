-- 1 credit is 1 naira. What an update costs is set in src/config/plans.ts, so the
-- server must always say it. Without this, one left out would cost 1 naira.
alter table public.updates alter column credits drop default;
