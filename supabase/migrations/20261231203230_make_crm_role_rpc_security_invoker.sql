-- Remove the SECURITY DEFINER execution path from the public CRM role RPC.
-- Authenticated callers can read only their own enabled access row because both
-- private tables retain their existing row-level security policies.
grant usage on schema private to authenticated;
grant select on table private.crm_admins, private.crm_partners to authenticated;

create or replace function public.crm_current_role()
returns text
language sql
stable
security invoker
set search_path = ''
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

revoke all on function public.crm_current_role() from public;
grant execute on function public.crm_current_role() to authenticated, service_role;
