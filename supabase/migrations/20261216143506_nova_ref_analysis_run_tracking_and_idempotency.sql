create table if not exists public.analysis_runs (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.referee_cases(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null default gen_random_uuid(),
  status text not null default 'queued' check (status in ('queued','processing','succeeded','failed')),
  model text,
  prompt_version text,
  error_code text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists analysis_runs_one_active_per_case_idx
  on public.analysis_runs(case_id) where status in ('queued','processing');
create unique index if not exists analysis_runs_request_id_idx
  on public.analysis_runs(request_id);
create index if not exists analysis_runs_user_created_idx
  on public.analysis_runs(user_id, created_at desc);
alter table public.analysis_runs enable row level security;
drop policy if exists "Users read own analysis runs" on public.analysis_runs;
create policy "Users read own analysis runs"
  on public.analysis_runs for select to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.analysis_runs from anon, authenticated;
grant select on public.analysis_runs to authenticated;
