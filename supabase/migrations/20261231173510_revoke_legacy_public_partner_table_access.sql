-- The CRM uses private.crm_partners through server-side SECURITY DEFINER RPCs.
-- The public.crm_partners relation is a legacy duplicate and is not queried by
-- the website, Admin CRM, Partner CRM, or Edge Functions. Remove inherited
-- client-role grants while preserving postgres/service_role administration.
REVOKE ALL ON TABLE public.crm_partners FROM anon, authenticated, PUBLIC;
