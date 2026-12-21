-- Increase pg_net's response window so the Edge Function can use its Free-plan
-- wall-clock budget. The Edge Function itself remains capped by Supabase at 150 seconds.
select cron.alter_job(
  job_id := (select jobid from cron.job where jobname = 'nova-ref-analysis-worker'),
  command := $job$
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
