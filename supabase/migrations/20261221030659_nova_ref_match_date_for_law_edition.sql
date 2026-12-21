alter table public.referee_cases
  add column if not exists match_date date;

comment on column public.referee_cases.match_date is
  'Optional actual match date used to select the IFAB Laws edition effective on the match date. Season is only a provisional fallback.';
