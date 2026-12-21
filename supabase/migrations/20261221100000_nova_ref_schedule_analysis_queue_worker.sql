-- Invoke the durable NOVA REF pgmq worker every minute.
-- The URL, private worker token, and publishable API key are read from Vault at runtime.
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

  perform cron.schedule(
    'nova-ref-analysis-worker',
    '* * * * *',
    $job$
      select net.http_post(
        url := (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'nova_ref_analysis_worker_url'
        ),
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || (
            select decrypted_secret
            from vault.decrypted_secrets
            where name = 'nova_ref_analysis_worker_token'
          ),
          'apikey', (
            select decrypted_secret
            from vault.decrypted_secrets
            where name = 'nova_ref_analysis_worker_apikey'
          )
        ),
        body := jsonb_build_object('worker', true),
        timeout_milliseconds := 145000
      ) as request_id;
    $job$
  );
end
$$;
