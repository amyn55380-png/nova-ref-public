-- Additive NOVA REF analysis compatibility layer. Applied to the primary Supabase project.
alter table public.referee_cases
  add column if not exists ai_processing_consent_at timestamptz,
  add column if not exists ai_processing_consent_version text;
alter table public.case_evidence
  add column if not exists sha256_hash text,
  add column if not exists hashed_at timestamptz;
alter table public.case_evidence
  drop constraint if exists case_evidence_sha256_hash_check;
alter table public.case_evidence
  add constraint case_evidence_sha256_hash_check
  check (sha256_hash is null or sha256_hash ~ '^[0-9a-f]{64}$');
create table if not exists public.case_reports (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.referee_cases(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  report_version integer not null check (report_version > 0),
  report_json jsonb not null,
  model_name text not null,
  knowledge_chunk_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  unique(case_id, report_version)
);
alter table public.case_reports enable row level security;
drop policy if exists "Users read own reports" on public.case_reports;
create policy "Users read own reports" on public.case_reports for select to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.case_reports from anon, authenticated;
grant select on public.case_reports to authenticated;
create table if not exists public.analysis_runs (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.referee_cases(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null default gen_random_uuid(),
  status text not null default 'queued' check (status in ('queued','processing','succeeded','failed')),
  model text, prompt_version text, error_code text, started_at timestamptz, finished_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index if not exists analysis_runs_one_active_per_case_idx
  on public.analysis_runs(case_id) where status in ('queued','processing');
create unique index if not exists analysis_runs_request_id_idx on public.analysis_runs(request_id);
create index if not exists analysis_runs_user_created_idx on public.analysis_runs(user_id, created_at desc);
alter table public.analysis_runs enable row level security;
drop policy if exists "Users read own analysis runs" on public.analysis_runs;
create policy "Users read own analysis runs" on public.analysis_runs for select to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.analysis_runs from anon, authenticated;
grant select on public.analysis_runs to authenticated;
