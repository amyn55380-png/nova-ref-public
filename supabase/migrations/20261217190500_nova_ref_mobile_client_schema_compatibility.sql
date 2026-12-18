-- Preserve the existing canonical created_by schema while supporting the installed mobile client.
alter table public.referee_cases
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists season text,
  add column if not exists incident_type text;
update public.referee_cases set user_id=created_by where user_id is null;
create or replace function public.nova_ref_sync_case_compat()
returns trigger language plpgsql set search_path='' as $$
begin
  if new.created_by is null then new.created_by:=new.user_id; end if;
  if new.user_id is null then new.user_id:=new.created_by; end if;
  return new;
end;
$$;
drop trigger if exists nova_ref_sync_case_compat_trg on public.referee_cases;
create trigger nova_ref_sync_case_compat_trg before insert or update on public.referee_cases
for each row execute function public.nova_ref_sync_case_compat();
alter table public.case_evidence
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists media_type text,
  add column if not exists file_size_bytes bigint;
update public.case_evidence
set user_id=created_by,
    media_type=case when mime_type like 'video/%' then 'video' else 'image' end,
    file_size_bytes=size_bytes
where user_id is null or media_type is null or file_size_bytes is null;
create or replace function public.nova_ref_sync_evidence_compat()
returns trigger language plpgsql set search_path='' as $$
begin
  if new.created_by is null then new.created_by:=new.user_id; end if;
  if new.user_id is null then new.user_id:=new.created_by; end if;
  if new.media_type is null and new.mime_type is not null then
    new.media_type:=case when new.mime_type like 'video/%' then 'video' else 'image' end;
  end if;
  if new.file_size_bytes is null then new.file_size_bytes:=new.size_bytes; end if;
  if new.size_bytes is null then new.size_bytes:=new.file_size_bytes; end if;
  return new;
end;
$$;
drop trigger if exists nova_ref_sync_evidence_compat_trg on public.case_evidence;
create trigger nova_ref_sync_evidence_compat_trg before insert or update on public.case_evidence
for each row execute function public.nova_ref_sync_evidence_compat();
