-- Additive compatibility bridge for the existing NOVA REF database.
-- Preserves legacy columns and rows; do not drop old schema.
alter table public.referee_cases
  add column if not exists created_by uuid references auth.users(id) on delete cascade,
  add column if not exists title text,
  add column if not exists match_context text,
  add column if not exists minute integer;
update public.referee_cases
set created_by=coalesce(created_by,user_id),
    title=coalesce(nullif(title,''),'حالة تحكيمية'),
    minute=coalesce(minute,nullif(match_minute,'')::integer)
where created_by is null or title is null or minute is null;
alter table public.referee_cases alter column created_by set not null;
alter table public.referee_cases alter column title set not null;
alter table public.referee_cases drop constraint if exists referee_cases_status_check;
alter table public.referee_cases add constraint referee_cases_status_check
 check(status in ('draft','submitted','analysed','analyzed','reviewed','needs_more_evidence','archived'));
create or replace function public.nova_ref_sync_case_owner()
returns trigger language plpgsql as $$
begin
 if new.created_by is null then new.created_by:=new.user_id; end if;
 if new.user_id is null then new.user_id:=new.created_by; end if;
 return new;
end; $$;
drop trigger if exists nova_ref_sync_case_owner_trg on public.referee_cases;
create trigger nova_ref_sync_case_owner_trg before insert or update on public.referee_cases
for each row execute function public.nova_ref_sync_case_owner();
alter table public.official_sources add column if not exists edition text,
 add column if not exists published_at date, add column if not exists verified_at timestamptz,
 add column if not exists content_hash text;
alter table public.official_sources drop constraint if exists official_sources_publisher_check;
alter table public.official_sources add constraint official_sources_publisher_check
 check(publisher in ('IFAB','The IFAB','FIFA','CONFEDERATION','NATIONAL_ASSOCIATION'));
create table if not exists public.official_source_passages (
 id uuid primary key default gen_random_uuid(),
 source_id uuid not null references public.official_sources(id) on delete cascade,
 law_number text not null, section_ref text not null, page_number integer,
 language text not null check(language in ('ar','en')),
 passage_text text not null check(char_length(passage_text) between 1 and 5000),
 passage_hash text not null, is_verified boolean not null default false,
 verified_at timestamptz, created_at timestamptz not null default now(),
 unique(source_id,law_number,section_ref,language)
);
create index if not exists official_source_passages_source_verified_idx
 on public.official_source_passages(source_id,is_verified);
alter table public.official_source_passages enable row level security;
drop policy if exists verified_official_passages_read on public.official_source_passages;
create policy verified_official_passages_read on public.official_source_passages for select to authenticated
 using(is_verified=true and exists(select 1 from public.official_sources s where s.id=source_id and s.is_active=true));
alter table public.case_evidence add column if not exists created_by uuid references auth.users(id) on delete cascade,
 add column if not exists mime_type text, add column if not exists size_bytes bigint;
update public.case_evidence set created_by=coalesce(created_by,user_id),
 mime_type=coalesce(mime_type,case media_type when 'image' then 'image/jpeg' when 'video' then 'video/mp4' else 'application/pdf' end),
 size_bytes=coalesce(size_bytes,file_size_bytes)
where created_by is null or mime_type is null or size_bytes is null;
alter table public.case_evidence alter column created_by set not null;
alter table public.case_evidence alter column mime_type set not null;
create or replace function public.nova_ref_sync_evidence_fields()
returns trigger language plpgsql as $$
begin
 if new.created_by is null then new.created_by:=new.user_id; end if;
 if new.user_id is null then new.user_id:=new.created_by; end if;
 if new.size_bytes is null then new.size_bytes:=new.file_size_bytes; end if;
 if new.file_size_bytes is null then new.file_size_bytes:=new.size_bytes; end if;
 if new.mime_type is not null then
  new.media_type:=case when new.mime_type like 'image/%' then 'image'
   when new.mime_type like 'video/%' then 'video' else 'document' end;
 end if;
 return new;
end; $$;
drop trigger if exists nova_ref_sync_evidence_fields_trg on public.case_evidence;
create trigger nova_ref_sync_evidence_fields_trg before insert or update on public.case_evidence
for each row execute function public.nova_ref_sync_evidence_fields();
create table if not exists public.case_analyses (
 id uuid primary key default gen_random_uuid(),
 case_id uuid not null references public.referee_cases(id) on delete cascade,
 created_by uuid not null references auth.users(id) on delete cascade,
 model text not null,prompt_version text not null,result jsonb not null,
 source_snapshot jsonb not null default '[]'::jsonb,
 human_review_status text not null default 'pending'
 check(human_review_status in ('pending','approved','rejected','amended')),
 created_at timestamptz not null default now()
);
create index if not exists case_analyses_case_idx on public.case_analyses(case_id,created_at desc);
alter table public.case_analyses enable row level security;
drop policy if exists analyses_read_own on public.case_analyses;
create policy analyses_read_own on public.case_analyses for select to authenticated using(created_by=auth.uid());
create table if not exists public.case_audit_log (
 id bigint generated always as identity primary key,
 case_id uuid not null references public.referee_cases(id) on delete cascade,
 actor_id uuid references auth.users(id) on delete set null,
 action text not null,details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create index if not exists case_audit_case_idx on public.case_audit_log(case_id,created_at desc);
alter table public.case_audit_log enable row level security;
drop policy if exists audit_read_own on public.case_audit_log;
create policy audit_read_own on public.case_audit_log for select to authenticated
 using(exists(select 1 from public.referee_cases c where c.id=case_id and c.user_id=auth.uid()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('case-evidence','case-evidence',false,52428800,array['video/mp4','video/quicktime','image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=52428800,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists evidence_storage_select_own on storage.objects;
create policy evidence_storage_select_own on storage.objects for select to authenticated using(
 bucket_id='case-evidence' and split_part(name,'/',1)=auth.uid()::text
 and exists(select 1 from public.referee_cases c where c.id::text=split_part(name,'/',2) and c.user_id=auth.uid()));
drop policy if exists evidence_storage_insert_own on storage.objects;
create policy evidence_storage_insert_own on storage.objects for insert to authenticated with check(
 bucket_id='case-evidence' and split_part(name,'/',1)=auth.uid()::text
 and exists(select 1 from public.referee_cases c where c.id::text=split_part(name,'/',2) and c.user_id=auth.uid()));
drop policy if exists evidence_storage_delete_own on storage.objects;
create policy evidence_storage_delete_own on storage.objects for delete to authenticated using(
 bucket_id='case-evidence' and split_part(name,'/',1)=auth.uid()::text
 and exists(select 1 from public.referee_cases c where c.id::text=split_part(name,'/',2) and c.user_id=auth.uid()));
