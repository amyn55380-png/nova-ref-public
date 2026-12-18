-- Rights-aware IFAB metadata and trigger hardening for NOVA REF.
-- Do not reproduce/store IFAB Law text without prior written permission.
alter table public.official_sources
  add column if not exists content_rights_status text not null default 'permission_required',
  add column if not exists ingestion_status text not null default 'metadata_only',
  add column if not exists authority_note text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'official_sources_content_rights_status_check'
      and conrelid = 'public.official_sources'::regclass
  ) then
    alter table public.official_sources
      add constraint official_sources_content_rights_status_check
      check (content_rights_status in ('permission_required','licensed','public_domain','authorized_api'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'official_sources_ingestion_status_check'
      and conrelid = 'public.official_sources'::regclass
  ) then
    alter table public.official_sources
      add constraint official_sources_ingestion_status_check
      check (ingestion_status in ('metadata_only','awaiting_permission','ready','paused'));
  end if;
end $$;

update public.official_sources
set content_rights_status = 'permission_required',
    ingestion_status = 'awaiting_permission',
    authority_note = 'Official IFAB source metadata only. Do not reproduce or store law text without prior written permission under IFAB Terms of Service.'
where slug in ('ifab-laws-2026-27-en-single','ifab-laws-2026-27-ar-single');

alter function public.set_updated_at() set search_path = '';
