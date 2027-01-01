# Secure Owner Dashboard — Implementation Plan

## Status
Planning branch: `feature/secure-owner-dashboard`

This document is a security-first implementation checklist. It does not claim that the dashboard, database objects, or storage bucket have been deployed.

## Verified production baseline (2027-01-01)
- One enabled CRM admin account and zero enabled CRM partner accounts.
- No `private.site_owners` table.
- No `public.site_properties` table.
- No Storage bucket named `property-media`.
- Existing CRM role lookup distinguishes `admin`, `partner`, and `none`; there is no separate owner capability.
- Production migration history needs reconciliation against the repository before new production migrations are applied.

## Required design

### 1. Separate owner authorization
- Add a private owner-membership record keyed to the Supabase Auth user UUID.
- Do not grant owner access from user-editable JWT metadata, browser storage, URL parameters, or a client-side role flag.
- Owner membership must be checked by database policies and server-side operations.
- Existing CRM admin and partner permissions remain unchanged; CRM admin must not implicitly become website owner.
- Provide a controlled bootstrap path for the verified primary owner. Never create a default password or expose a service-role key to the browser.

### 2. Property content model
Create a public-facing property table with fields for:
- UUID, title, description, property type and listing intent.
- Location/address display fields, price and currency.
- Bedrooms, bathrooms, area and area unit (nullable where not applicable).
- Image paths, publication state, featured flag, sort order.
- Created/updated timestamps and author UUID.

Public users may read published properties only. Owner may create, update, publish/unpublish and archive records. Validate required fields and constrain numeric values.

### 3. Image storage
- Define a dedicated bucket for property media.
- Apply Storage object policies that allow writes/deletes only to the owner.
- Public reads must expose only intentionally published property images; use private storage plus signed delivery if the public-bucket exposure model is not acceptable.
- Validate MIME type, file size, and generated object paths. Never trust a client-supplied path or filename.

### 4. Public website integration
- Render published property records from the database.
- Keep unpublished drafts and owner controls out of public responses.
- Retain current lead capture behavior and existing lead records.
- Provide safe empty/error states if the property query fails.

### 5. Owner interface
- Dedicated owner sign-in and session handling using Supabase Auth.
- Responsive English interface usable from desktop and mobile browsers.
- Create/edit property form, image upload, preview, publish/unpublish, archive, and sign-out.
- Re-check owner authorization on every privileged database/storage operation.

## Migration safety gate
1. Reconcile the production migration ledger with repository migration files using a disposable/staging Supabase project first.
2. Review the exact SQL diff and RLS policies.
3. Run positive and negative authorization tests in staging.
4. Back up production and verify a restorable encrypted artifact before production changes.
5. Apply the reviewed migration once; verify schema, RLS, storage policies, and rollback/recovery procedure.
6. Deploy frontend only after backend checks pass.

Do not replay the schema-recovery inventory against production blindly.

## Minimum acceptance tests
- Anonymous user can read published properties but cannot read drafts.
- Anonymous user cannot insert, update, delete, or upload.
- CRM partner cannot access owner dashboard or mutate property content.
- CRM admin without explicit owner membership cannot access owner dashboard or mutate property content.
- Explicit owner can create/edit/publish/unpublish/archive properties and upload/delete allowed media.
- Revoking owner membership immediately blocks subsequent privileged requests.
- Public site displays published records only and does not leak private storage paths or draft content.
- Existing CRM login, lead access, lead submission, partner workflows, and existing leads remain unaffected.
- Mobile and desktop owner sessions work; sign-out invalidates access.

## Deployment status
No production database, Storage, Auth, or website changes are made by this planning document. Implementation and verification remain pending.
