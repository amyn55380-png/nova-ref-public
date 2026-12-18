do $$
begin
  if not exists (select 1 from cron.job where jobname = 'nova-ref-analysis-worker') then
    perform cron.schedule(
      'nova-ref-analysis-worker',
      '* * * * *',
      $cron$
        select net.http_post(
          url := (select decrypted_secret from vault.decrypted_secrets where name = 'nova_ref_analysis_worker_url'),
          body := jsonb_build_object('source', 'cron'),
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'nova_ref_analysis_worker_token')
          ),
          timeout_milliseconds := 150000
        );
      $cron$
    );
  end if;
end
$$;
