# Rollback: NOVA REF local-only evidence transition

The privacy migration removes only the authenticated INSERT policies on the two legacy evidence buckets. It does not delete any objects, buckets, metadata rows, or user cases.

If a deliberate, separately approved rollback is required, restore the original policies with:

```sql
create policy evidence_storage_insert_own
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'case-evidence'
  and split_part(name, '/', 1) = auth.uid()::text
  and exists (
    select 1
    from public.referee_cases c
    where c.id::text = split_part(name, '/', 2)
      and c.user_id = auth.uid()
  )
);

create policy "Users upload evidence into own folder"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'nova-ref-evidence'
  and (storage.foldername(name))[1] = auth.uid()::text
);
```

Restoring these policies re-enables cloud uploads and therefore must not be done while local-only media privacy is required.

The scheduled worker is also paused. Do not reactivate it until the previous `analyze-case` implementation and its matching `verify_jwt` configuration have been deliberately restored and reviewed:

\`\`\`sql
select cron.alter_job(
  job_id := (select jobid from cron.job where jobname = 'nova-ref-analysis-worker'),
  active := true
);
\`\`\`
