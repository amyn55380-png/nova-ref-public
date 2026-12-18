do $$
declare
  v_schema text;
  v_jobid bigint;
begin
  select n.nspname into v_schema
  from pg_extension e join pg_namespace n on n.oid=e.extnamespace
  where e.extname='pg_net';
  if v_schema='public' then
    select jobid into v_jobid from cron.job where jobname='nova-ref-analysis-worker' limit 1;
    if v_jobid is not null then perform cron.unschedule(v_jobid); end if;
    execute 'drop extension pg_net';
    execute 'create extension pg_net with schema extensions';
  end if;
end
$$;
