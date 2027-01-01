-- Profile privacy, part 2 of 2: hide profiles of people you share no list with.
-- Run AFTER the app change that calls find_user_id_by_email is deployed.
-- Safe to re-run.

-- True when the caller and p_user_id both belong to at least one list
create or replace function public.shares_list_with(p_user_id uuid)
returns boolean as $$
  with members as (
    select id as list_id, owner_id as user_id from public.lists
    union all
    select list_id, shared_with_id from public.list_shares
  )
  select exists (
    select 1
    from members mine
    join members theirs on theirs.list_id = mine.list_id
    where mine.user_id = auth.uid() and theirs.user_id = p_user_id
  );
$$ language sql security definer stable set search_path = public, pg_temp;

revoke execute on function public.shares_list_with(uuid) from public, anon;
grant execute on function public.shares_list_with(uuid) to authenticated;

alter policy "profiles_select" on public.profiles
  to authenticated
  using (id = auth.uid() or public.shares_list_with(id));
