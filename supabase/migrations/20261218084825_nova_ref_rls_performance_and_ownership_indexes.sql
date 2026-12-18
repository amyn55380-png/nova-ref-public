-- NOVA REF: optimize row-level security predicates and index foreign-key ownership lookups.
drop policy if exists analyses_read_own on public.case_analyses;
create policy analyses_read_own on public.case_analyses
  for select to authenticated
  using (created_by = (select auth.uid()));

drop policy if exists audit_read_own on public.case_audit_log;
create policy audit_read_own on public.case_audit_log
  for select to authenticated
  using (
    exists (
      select 1 from public.referee_cases c
      where c.id = case_audit_log.case_id
        and c.created_by = (select auth.uid())
    )
  );

drop policy if exists evidence_select_own on public.case_evidence;
create policy evidence_select_own on public.case_evidence
  for select to authenticated
  using (created_by = (select auth.uid()));

drop policy if exists evidence_delete_own on public.case_evidence;
create policy evidence_delete_own on public.case_evidence
  for delete to authenticated
  using (created_by = (select auth.uid()));

drop policy if exists evidence_insert_own on public.case_evidence;
create policy evidence_insert_own on public.case_evidence
  for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and exists (
      select 1 from public.referee_cases c
      where c.id = case_evidence.case_id
        and c.created_by = (select auth.uid())
    )
  );

drop policy if exists cases_select_own on public.referee_cases;
create policy cases_select_own on public.referee_cases
  for select to authenticated
  using (created_by = (select auth.uid()));

drop policy if exists cases_insert_own on public.referee_cases;
create policy cases_insert_own on public.referee_cases
  for insert to authenticated
  with check (created_by = (select auth.uid()));

create index if not exists case_analyses_created_by_idx on public.case_analyses(created_by);
create index if not exists case_audit_log_actor_id_idx on public.case_audit_log(actor_id);
create index if not exists case_evidence_created_by_idx on public.case_evidence(created_by);
create index if not exists case_evidence_user_id_idx on public.case_evidence(user_id);
create index if not exists case_reports_user_id_idx on public.case_reports(user_id);
create index if not exists referee_cases_user_id_idx on public.referee_cases(user_id);
