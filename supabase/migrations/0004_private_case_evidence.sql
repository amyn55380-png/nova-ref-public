insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('case-evidence','case-evidence',false,52428800,array['video/mp4','video/quicktime','image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false,file_size_limit=52428800,allowed_mime_types=excluded.allowed_mime_types;
create table public.case_evidence (
 id uuid primary key default gen_random_uuid(),
 case_id uuid not null references public.referee_cases(id) on delete cascade,
 created_by uuid not null references auth.users(id) on delete cascade,
 storage_path text not null unique,
 original_filename text not null,
 mime_type text not null check(mime_type in ('video/mp4','video/quicktime','image/jpeg','image/png','image/webp')),
 size_bytes bigint not null check(size_bytes between 1 and 52428800),
 created_at timestamptz not null default now()
);
create index case_evidence_case_idx on public.case_evidence(case_id,created_at);
alter table public.case_evidence enable row level security;
create policy evidence_select_own on public.case_evidence for select to authenticated using(created_by=auth.uid());
create policy evidence_insert_own on public.case_evidence for insert to authenticated with check(created_by=auth.uid() and exists(select 1 from public.referee_cases c where c.id=case_id and c.created_by=auth.uid()));
create policy evidence_delete_own on public.case_evidence for delete to authenticated using(created_by=auth.uid());
create policy evidence_storage_select_own on storage.objects for select to authenticated using(bucket_id='case-evidence' and split_part(name,'/',1)=auth.uid()::text and exists(select 1 from public.referee_cases c where c.id::text=split_part(name,'/',2) and c.created_by=auth.uid()));
create policy evidence_storage_insert_own on storage.objects for insert to authenticated with check(bucket_id='case-evidence' and split_part(name,'/',1)=auth.uid()::text and exists(select 1 from public.referee_cases c where c.id::text=split_part(name,'/',2) and c.created_by=auth.uid()));
create policy evidence_storage_delete_own on storage.objects for delete to authenticated using(bucket_id='case-evidence' and split_part(name,'/',1)=auth.uid()::text and exists(select 1 from public.referee_cases c where c.id::text=split_part(name,'/',2) and c.created_by=auth.uid()));
