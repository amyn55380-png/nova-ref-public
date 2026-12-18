-- Restrict per-user AI quota mutation to trusted server-side calls only.
create or replace function public.consume_ai_quota(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_count integer;
  v_daily_limit constant integer := 30;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Service role required';
  end if;
  if p_user_id is null then
    raise exception 'User id required';
  end if;
  insert into public.ai_usage_daily (user_id, usage_date, request_count)
  values (p_user_id, current_date, 1)
  on conflict (user_id, usage_date)
  do update set request_count = public.ai_usage_daily.request_count + 1
  returning request_count into v_count;
  if v_count > v_daily_limit then
    update public.ai_usage_daily set request_count = request_count - 1
    where user_id = p_user_id and usage_date = current_date;
    return false;
  end if;
  return true;
end;
$function$;
revoke all on function public.consume_ai_quota(uuid) from public, anon, authenticated;
grant execute on function public.consume_ai_quota(uuid) to service_role;
-- Lock down the legacy zero-argument RPC as well; the Edge Function uses the UUID-scoped overload.
revoke all on function public.consume_ai_quota() from public, anon, authenticated;
