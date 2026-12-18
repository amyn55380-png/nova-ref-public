alter table public.referee_cases
  add column if not exists ai_processing_consent_at timestamptz,
  add column if not exists ai_processing_consent_version text;
alter table public.referee_cases
  drop constraint if exists referee_cases_ai_processing_consent_check;
alter table public.referee_cases
  add constraint referee_cases_ai_processing_consent_check
  check (ai_processing_consent_at is null or nullif(btrim(ai_processing_consent_version),'') is not null);
