-- Profile privacy, part 1 of 2: exact-email lookup for the share dialog.
-- Run BEFORE deploying the app change that calls find_user_id_by_email.
-- Safe to re-run.

-- Reads auth.users rather than profiles because users can edit their own
-- profile row, so profiles.email can't be trusted to identify someone.
create or replace function public.find_user_id_by_email(p_email text)
returns uuid as $$
  select id from auth.users
  where lower(email) = lower(trim(p_email))
  limit 1;
$$ language sql security definer stable set search_path = public, pg_temp;

revoke execute on function public.find_user_id_by_email(text) from public, anon;
grant execute on function public.find_user_id_by_email(text) to authenticated;
