-- NOVA REF local-only privacy lock.
-- Stop the scheduled legacy worker so no queued video/frame evidence can be sent to Gemini.
do $$
declare
  v_job_id bigint;
begin
  select jobid into v_job_id
  from cron.job
  where jobname = 'nova-ref-analysis-worker'
  limit 1;

  if v_job_id is not null then
    perform cron.unschedule(v_job_id);
  end if;
end
$$;

-- Mark any work that was waiting for the retired cloud worker as failed,
-- with an explicit reason instead of leaving it indefinitely queued.
update public.analysis_runs
set status = 'failed',
    error_code = 'local_only_privacy_lock',
    finished_at = now(),
    updated_at = now()
where status in ('queued', 'processing');
