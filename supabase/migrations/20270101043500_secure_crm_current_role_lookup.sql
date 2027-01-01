-- Run CRM role lookup with narrowly scoped definer rights.
-- The private CRM membership tables intentionally have no direct grants
-- for authenticated users; this function exposes only the caller's role.
create or replace function public.crm_current_role()
returns text
language sql
stable
security definer
set search_path to ''
as $function$
  select case
    when exists (
      select 1 from private.crm_admins a
      where a.user_id = (select auth.uid()) and a.enabled = true
    ) then 'admin'
    when exists (
      select 1 from private.crm_partners p
      where p.user_id = (select auth.uid()) and p.enabled = true
    ) then 'partner'
    else 'none'
  end;
$function$;

revoke all on function public.crm_current_role() from public, anon;
grant execute on function public.crm_current_role() to authenticated, service_role;
