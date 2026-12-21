create or replace function public.verify_nova_ref_analysis_worker_token(p_token text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from vault.decrypted_secrets s
    where s.name = 'nova_ref_analysis_worker_token'
      and extensions.digest(coalesce(p_token, ''), 'sha256') =
          extensions.digest(s.decrypted_secret, 'sha256')
  );
$$;

create or replace function public.enqueue_nova_ref_analysis_job(
  p_case_id uuid,
  p_user_id uuid,
  p_analysis_run_id uuid,
  p_request_id uuid
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_msg_id bigint;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service_role required';
  end if;
  select msg_id into v_msg_id
  from pgmq.send('nova_ref_analysis', jsonb_build_object(
    'case_id', p_case_id,
    'user_id', p_user_id,
    'analysis_run_id', p_analysis_run_id,
    'request_id', p_request_id
  ))
  limit 1;
  return v_msg_id;
end;
$$;

create or replace function public.claim_nova_ref_analysis_job()
returns table(msg_id bigint, read_ct integer, message jsonb)
language sql
security definer
set search_path = ''
as $$
  select q.msg_id, q.read_ct, q.message
  from pgmq.read('nova_ref_analysis', 180, 1) q;
$$;

create or replace function public.complete_nova_ref_analysis_job(p_msg_id bigint)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select pgmq.delete('nova_ref_analysis', p_msg_id);
$$;

create or replace function public.archive_nova_ref_analysis_job(p_msg_id bigint)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select pgmq.archive('nova_ref_analysis', p_msg_id);
$$;

revoke all on function public.verify_nova_ref_analysis_worker_token(text) from public, anon, authenticated;
revoke all on function public.enqueue_nova_ref_analysis_job(uuid,uuid,uuid,uuid) from public, anon, authenticated;
revoke all on function public.claim_nova_ref_analysis_job() from public, anon, authenticated;
revoke all on function public.complete_nova_ref_analysis_job(bigint) from public, anon, authenticated;
revoke all on function public.archive_nova_ref_analysis_job(bigint) from public, anon, authenticated;
grant execute on function public.verify_nova_ref_analysis_worker_token(text) to service_role;
grant execute on function public.enqueue_nova_ref_analysis_job(uuid,uuid,uuid,uuid) to service_role;
grant execute on function public.claim_nova_ref_analysis_job() to service_role;
grant execute on function public.complete_nova_ref_analysis_job(bigint) to service_role;
grant execute on function public.archive_nova_ref_analysis_job(bigint) to service_role;

do $$
declare
  v_token text;
begin
  if not exists (select 1 from vault.secrets where name = 'nova_ref_analysis_worker_token') then
    v_token := encode(extensions.gen_random_bytes(32), 'hex');
    perform vault.create_secret(v_token, 'nova_ref_analysis_worker_token', 'Private bearer token for the NOVA REF pgmq cron worker. Never expose.');
  end if;
  if not exists (select 1 from vault.secrets where name = 'nova_ref_analysis_worker_url') then
    perform vault.create_secret('https://lrpegkpfzxsqawzgvcac.supabase.co/functions/v1/analyze-case', 'nova_ref_analysis_worker_url', 'Internal Supabase Edge Function URL for the NOVA REF analysis queue worker.');
  end if;
end
$$;
