-- Pause the legacy one-minute worker. The queue was verified empty before this change.
-- This is reversible; do not reactivate unless the remote analysis endpoint and upload
-- permissions are deliberately restored as a separate, explicit rollback.
select cron.alter_job(
  job_id := (select jobid from cron.job where jobname = 'nova-ref-analysis-worker'),
  active := false
);
