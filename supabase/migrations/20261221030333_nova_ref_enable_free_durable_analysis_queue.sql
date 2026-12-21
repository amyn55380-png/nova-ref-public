create extension if not exists pgmq;
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
do $$
begin
  if not exists (select 1 from pgmq.meta where queue_name = 'nova_ref_analysis') then
    perform pgmq.create('nova_ref_analysis');
  end if;
end
$$;
