-- Add indexes for foreign-key columns flagged by Supabase performance checks.
-- These indexes are additive and do not change row-level security or data.
create index if not exists case_analyses_created_by_idx
  on public.case_analyses (created_by);
create index if not exists case_audit_log_actor_id_idx
  on public.case_audit_log (actor_id);
create index if not exists case_evidence_created_by_idx
  on public.case_evidence (created_by);
create index if not exists case_evidence_user_id_idx
  on public.case_evidence (user_id);
create index if not exists case_reports_user_id_idx
  on public.case_reports (user_id);
create index if not exists messages_user_id_idx
  on public.messages (user_id);
create index if not exists official_knowledge_chunks_source_id_idx
  on public.official_knowledge_chunks (source_id);
create index if not exists referee_cases_created_by_idx
  on public.referee_cases (created_by);
