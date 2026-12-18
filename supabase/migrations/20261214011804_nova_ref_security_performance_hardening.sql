-- RLS query plan optimization and safe trigger function search paths.
drop policy if exists analyses_read_own on public.case_analyses;
create policy analyses_read_own on public.case_analyses for select to authenticated using(created_by=(select auth.uid()));
drop policy if exists audit_read_own on public.case_audit_log;
create policy audit_read_own on public.case_audit_log for select to authenticated
 using(exists(select 1 from public.referee_cases c where c.id=case_id and c.user_id=(select auth.uid())));
drop policy if exists "Users manage own evidence metadata" on public.case_evidence;
create policy "Users manage own evidence metadata" on public.case_evidence for all to authenticated
 using(user_id=(select auth.uid()) and exists(select 1 from public.referee_cases c where c.id=case_id and c.user_id=(select auth.uid())))
 with check(user_id=(select auth.uid()) and exists(select 1 from public.referee_cases c where c.id=case_id and c.user_id=(select auth.uid())));
drop policy if exists "Users read own reports" on public.case_reports;
create policy "Users read own reports" on public.case_reports for select to authenticated using(user_id=(select auth.uid()));
drop policy if exists "Users manage own referee cases" on public.referee_cases;
create policy "Users manage own referee cases" on public.referee_cases for all to authenticated
 using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create or replace function public.nova_ref_sync_case_owner()
returns trigger language plpgsql set search_path='' as $$
begin
 if new.created_by is null then new.created_by:=new.user_id; end if;
 if new.user_id is null then new.user_id:=new.created_by; end if;
 return new;
end; $$;
create or replace function public.nova_ref_sync_evidence_fields()
returns trigger language plpgsql set search_path='' as $$
begin
 if new.created_by is null then new.created_by:=new.user_id; end if;
 if new.user_id is null then new.user_id:=new.created_by; end if;
 if new.size_bytes is null then new.size_bytes:=new.file_size_bytes; end if;
 if new.file_size_bytes is null then new.file_size_bytes:=new.size_bytes; end if;
 if new.mime_type is not null then new.media_type:=case when new.mime_type like 'image/%' then 'image' when new.mime_type like 'video/%' then 'video' else 'document' end; end if;
 return new;
end; $$;
