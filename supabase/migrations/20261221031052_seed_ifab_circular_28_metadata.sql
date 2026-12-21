insert into public.official_sources
  (slug,publisher,title,canonical_url,edition,published_at,is_active,content_rights_status,ingestion_status,authority_note)
values
  ('ifab-circular-28-2024-en','The International Football Association Board (IFAB)','IFAB Circular No. 28 (2024) — 2024/25 implementation timing','https://downloads.theifab.com/downloads/circular-28?l=en','2024/25','2024-03-21',false,'permission_required','metadata_only','Official IFAB circular metadata only, issued 21 March 2024. It states that competitions beginning before 1 July 2024 may implement the 2024/25 changes earlier or delay them until no later than the start of their next competition. No text is stored; verify the competition-specific decision separately.')
on conflict (slug) do update set
  publisher=excluded.publisher,title=excluded.title,canonical_url=excluded.canonical_url,edition=excluded.edition,published_at=excluded.published_at,
  is_active=false,content_rights_status='permission_required',ingestion_status='metadata_only',
  authority_note=excluded.authority_note;
