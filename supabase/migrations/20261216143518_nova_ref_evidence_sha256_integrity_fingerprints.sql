alter table public.case_evidence
  add column if not exists sha256_hash text,
  add column if not exists hashed_at timestamptz;
alter table public.case_evidence
  drop constraint if exists case_evidence_sha256_hash_check;
alter table public.case_evidence
  add constraint case_evidence_sha256_hash_check
  check (sha256_hash is null or sha256_hash ~ '^[0-9a-f]{64}$');
