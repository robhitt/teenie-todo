-- Security hardening, applied to production 2027-01-01 via the SQL Editor.
-- Safe to re-run.
--
-- Related dashboard change (not expressible in SQL): the Email auth provider
-- was disabled under Authentication > Sign In / Providers. The app only uses
-- Google OAuth.

-- Profiles contain emails, so signed-out visitors must not be able to read them
alter policy "profiles_select" on public.profiles to authenticated;

-- Users can only create lists under their own account
alter policy "lists_insert" on public.lists
  to authenticated
  with check (owner_id = auth.uid());

-- Pin search_path so functions always resolve the intended tables
alter function public.accept_invite(text) set search_path = public, pg_temp;
alter function public.handle_new_user() set search_path = public, pg_temp;
alter function public.is_list_owner(uuid) set search_path = public, pg_temp;
alter function public.has_list_access(uuid) set search_path = public, pg_temp;
alter function public.update_updated_at() set search_path = public, pg_temp;
alter function public.set_list_owner() set search_path = public, pg_temp;

-- Only signed-in users can accept invites; handle_new_user is trigger-only.
-- is_list_owner / has_list_access stay callable because RLS policies use them
-- (including for the signed-out api/keepalive query).
revoke execute on function public.accept_invite(text) from public, anon;
grant execute on function public.accept_invite(text) to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
