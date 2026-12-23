-- Stop authenticated clients from uploading new media to legacy evidence buckets.
-- Existing objects and their read/delete policies are intentionally preserved.
drop policy if exists evidence_storage_insert_own on storage.objects;
drop policy if exists "Users upload evidence into own folder" on storage.objects;
