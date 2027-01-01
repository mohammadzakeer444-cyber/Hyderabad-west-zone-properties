-- Allow authenticated CRM users to update only the lead status column.
-- Row-level security policies continue to restrict rows to enabled admins
-- and partners assigned to the lead. Do not grant broader table UPDATE access.
grant update (lead_status) on table public.property_leads to authenticated;
