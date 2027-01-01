-- Use caller privileges for the CRM role lookup. Membership rows are protected by RLS.
grant select on table private.crm_admins, private.crm_partners to authenticated;
alter function public.crm_current_role() security invoker;
alter function public.crm_current_role() set search_path to '';
revoke all on function public.crm_current_role() from public, anon;
grant execute on function public.crm_current_role() to authenticated, service_role;
