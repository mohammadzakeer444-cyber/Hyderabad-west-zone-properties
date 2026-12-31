-- Keep CRM lead updates limited to the status field.
-- Row-level UPDATE policies still restrict which leads each signed-in user may update.
REVOKE UPDATE ON TABLE public.property_leads FROM authenticated;
GRANT UPDATE (lead_status) ON TABLE public.property_leads TO authenticated;
