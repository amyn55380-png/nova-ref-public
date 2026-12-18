-- A user may create and read their own cases, but cannot alter moderation status.
drop policy if exists cases_update_own on public.referee_cases;
revoke update on public.referee_cases from authenticated;
