-- NOVA REF local-only privacy lock.
-- Stop the scheduled legacy worker when pg_cron is installed.
do $$
declare
  v_job_id bigint;
begin
  if to_regclass('cron.job') is not null then
    execute $query$
      select jobid
      from cron.job
      where jobname = 'nova-ref-analysis-worker'
      limit 1
    $query$ into v_job_id;

    if v_job_id is not null then
      execute 'select cron.unschedule($1)' using v_job_id;
    end if;
  end if;
end
$$;

-- Mark work waiting for the retired cloud worker as failed rather than leaving it queued.
update public.analysis_runs
set status = 'failed',
    error_code = 'local_only_privacy_lock',
    finished_at = now(),
    updated_at = now()
where status in ('queued', 'processing');
