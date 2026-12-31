# Supabase application-schema recovery inventory

**Captured:** 2027-01-01  
**Project:** `fhuqxvwgilujsomvhghc` (production)  
**Purpose:** A verified catalog to aid reconstruction of the application-owned schema. This is an inventory, **not** a tested restore script or a complete Supabase project backup.

> Never replay this document against production. Never reset production to test recovery. The original migration history is incomplete in GitHub. Rebuild on a separate empty Supabase project, add required Auth users/configuration and secrets separately, compare all policies/grants/functions, and only then consider a controlled cutover.

## Application tables and columns

### `public.property_leads`
| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid | NO | gen_random_uuid() |
| created_at | timestamptz | NO | now() |
| full_name | text | NO | — |
| phone | text | NO | — |
| intent | text | YES | — |
| property_category | text | YES | — |
| preferred_location | text | YES | — |
| budget | text | YES | — |
| size_requirement | text | YES | — |
| buying_timeline | text | YES | — |
| site_visit_preference | text | YES | — |
| notes | text | YES | — |
| consent | boolean | NO | false |
| lead_status | text | NO | 'new' |
| assigned_partner_id | uuid | YES | — |

Constraints:
- Primary key `id`.
- `full_name`: trimmed length 2–100.
- `phone`: `^([+]91[- ]?)?[6-9][0-9]{9}$`.
- `notes`: null or at most 2000 characters.
- `lead_status`: one of `new, contacted, verified, qualified, visit_scheduled, converted, closed, spam`.
- `assigned_partner_id` references `private.crm_partners(user_id)`, ON DELETE SET NULL.

Indexes:
- `property_leads_pkey` unique on `id`.
- `property_leads_assigned_partner_id_idx` on `assigned_partner_id`.
- `property_leads_created_at_idx` on `created_at DESC`.
- `property_leads_status_created_at_idx` on `(lead_status, created_at DESC)`.

### `private.crm_admins`
- `user_id uuid NOT NULL` primary key, references `auth.users(id)` ON DELETE CASCADE.
- `enabled boolean NOT NULL DEFAULT true`.
- `created_at timestamptz NOT NULL DEFAULT now()`.
- Unique primary-key index on `user_id`.

### `private.crm_partners`
- `user_id uuid NOT NULL` primary key, references `auth.users(id)` ON DELETE CASCADE.
- `enabled boolean NOT NULL DEFAULT true`.
- `created_at timestamptz NOT NULL DEFAULT now()`.
- Unique primary-key index on `user_id`.

### `public.crm_partners` (legacy compatibility table)
- `user_id uuid NOT NULL`, `enabled boolean NOT NULL DEFAULT true`, `created_at timestamptz NOT NULL DEFAULT now()`.
- Primary key/index on `user_id`.
- RLS is enabled; authenticated users can SELECT only their own enabled row.
- Do not assume this table is the canonical partner registry; current assignment FK and admin RPC use `private.crm_partners`.

### `private.property_lead_rate_limit_secret`
- `singleton boolean NOT NULL DEFAULT true`, primary key, CHECK(singleton).
- `secret bytea NOT NULL`.
- **Secret value intentionally not exported here.** Must be backed up securely from a controlled secret-management process; never place it in Git.

### `private.property_lead_rate_limits`
- `phone_hash bytea NOT NULL` primary key.
- `window_started_at timestamptz NOT NULL`.
- `request_count integer NOT NULL CHECK(request_count > 0)`.

## Row-level security

RLS is enabled on all six application tables above. No table has FORCE ROW LEVEL SECURITY.

Policies observed:
- `private.crm_admins`: authenticated SELECT own row only when enabled.
- `private.crm_partners`: authenticated SELECT own row only when enabled.
- `public.crm_partners`: authenticated SELECT own row only when enabled.
- `public.property_leads`: authenticated SELECT when user is an enabled admin, or an enabled partner assigned to that lead.
- `public.property_leads`: authenticated UPDATE when user is an enabled admin, or an enabled partner assigned to that lead. USING and WITH CHECK enforce the same scope.

Important column privileges on `public.property_leads`:
- authenticated has SELECT.
- authenticated has column-specific UPDATE on `lead_status` only; no table-wide UPDATE.
- authenticated cannot update `phone` or `full_name`.
- anon has no table privileges; service_role has full CRUD.

## Database functions

The RPCs below use an empty search_path. `crm_current_role()` is now SECURITY INVOKER; the other three privileged RPCs remain SECURITY DEFINER and explicitly enforce their caller role.

- `public.crm_current_role()` returns `admin`, `partner`, or `none` based on enabled membership. SECURITY INVOKER, empty search_path; authenticated users receive SELECT on the private membership tables but RLS permits only their own enabled row. EXECUTE: authenticated, service_role, postgres.
- `public.consume_property_lead_rate_limit(p_phone text)` returns boolean. EXECUTE: service_role and postgres only. Uses `extensions.hmac`, private secret, 15-minute windows, max 5 requests, and removes rows older than one day.
- `public.crm_admin_assign_lead(p_lead_id uuid, p_partner_id uuid)` returns jsonb. Requires `auth.role() = service_role`; validates enabled partner; updates assignment. EXECUTE: service_role and postgres only.
- `public.crm_admin_manage_partner(p_action text, p_user_id uuid, p_enabled boolean)` returns jsonb. Requires service_role; supports list, upsert, set_enabled. EXECUTE: service_role and postgres only.

No triggers were returned by the information_schema trigger inventory for public/private schemas.

## Live application integration (separate from schema)

- Edge Function `submit-property-lead`: ACTIVE, version 4, `verify_jwt=false`; validates public enquiry and persists using service role. Browser CORS is restricted to the current Cloudflare Workers origin. Source is tracked at `supabase/functions/submit-property-lead/index.ts`.
- Edge Function `crm-partner-admin`: ACTIVE, version 6, `verify_jwt=false`; verifies caller session and admin role itself before service-role partner management. Browser CORS is restricted to the current Cloudflare Workers origin. Deployed source is tracked at `supabase/functions/crm-partner-admin/index.ts`.
- Edge Function source and secrets must be separately preserved/redeployed; they are not restored by this SQL inventory.
- Supabase Auth users/settings, OAuth/SMTP, Storage objects, DNS/custom domains, Edge Function secrets, Vault values, and other managed configuration are outside this inventory.

## Verification / known limitations

- Production has 16 migration-ledger entries; three migration SQL files currently exist in the repository. The `crm_current_role()` security-invoker migration is applied and tracked. Thirteen original migration scripts were not found, plus the duplicate-name migration entry is separately documented in `RECOVERY-GUIDE.md`.
- This inventory was read from live catalogs on 2027-01-01. It does not include table data, Auth users, private secret bytes, all global role grants, extension installation metadata, or managed Supabase configuration.
- A successful restore test has **not** been performed. Do not represent this file as a complete disaster-recovery backup.
