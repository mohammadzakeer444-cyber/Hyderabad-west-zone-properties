-- CRM role lookup runs with caller privileges; membership tables use per-user RLS.
grant select on table private.crm_admins, private.crm_partners to authenticated;
create or replace function public.crm_current_role()
returns text
language sql
stable
security invoker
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
