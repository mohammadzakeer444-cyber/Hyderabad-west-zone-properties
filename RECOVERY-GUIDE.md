# Hyderabad West Zone Properties — Recovery Guide

This guide explains how to recover access if the admin phone is lost, reset, damaged, or the app is deleted.

## 1. Use the CRM from any device

The CRM is cloud-hosted. Leads are stored in Supabase, not only on the Android phone.

- Admin CRM: https://hyderabad-west-zone-properties.mohammadzakeer444.workers.dev/crm.html
- Public website: https://hyderabad-west-zone-properties.mohammadzakeer444.workers.dev/
- Partner portal: https://hyderabad-west-zone-properties.mohammadzakeer444.workers.dev/partner.html

Open the Admin CRM link in a browser on a replacement phone, tablet, or computer and sign in with the existing admin email and password. The browser link is the fallback if the Android app is unavailable.

## 2. If the admin password is forgotten

1. Open the Admin CRM link.
2. Enter the registered admin email address.
3. Select the password reset option.
4. Follow the reset link delivered to the registered email and set a new password.

Keep access to the registered email account safe. Do not share password-reset links, passwords, or one-time codes.

## 3. Download a copy of lead records

After signing in as Admin, load the enquiries and select CRM Backup CSV. Store the downloaded CSV in a secure location separate from the phone, such as a private cloud drive and an encrypted offline copy.

The CSV contains customer personal information. Restrict access. Do not put it in a public GitHub repository, public folder, or group chat.

Important: this CSV is a copy of lead rows only, not a full Supabase database backup. The scheduled Supabase CLI workflow separately exports roles, schema, database data, and the `supabase_migrations` schema/data history. The Supabase CLI `db dump` excludes Supabase-managed schemas, including `auth` and `storage`, and extension-managed schemas. Therefore this SQL archive does **not** include Auth user records (`auth.users`), Storage metadata, or uploaded Storage object files. These must be handled separately using Supabase-supported export/recovery methods. Do not assume that this archive alone can recreate user accounts, Storage buckets, or uploaded files. Auth/SMTP/OAuth provider settings, custom policies or triggers on managed schemas, Edge Function deployments/secrets, and Storage object binaries need separate recovery. The CRM currently has no CSV restore/import button.

## 4. Website and source-code recovery

- GitHub source: https://github.com/mohammadzakeer444-cyber/Hyderabad-west-zone-properties
- Cloudflare hosts the live website and CRM pages.
- Supabase hosts the database and server-side functions.

Keep access to GitHub, Cloudflare, Supabase, and the registered admin email account. Enable two-factor authentication where available. Store recovery codes separately from the phone.

## 5. Database backup limitation and next step

The Supabase project is on the Free plan. Supabase states that Free projects do not receive automatic daily database backups; manual exports using the Supabase CLI and off-site storage are recommended. The admin CSV button is a useful lead-record copy, but it is not a substitute for a full database backup.

Official guidance: https://supabase.com/docs/guides/platform/backups

A full, restorable database backup needs to be created periodically with the Supabase CLI command supabase db dump and stored securely outside this repository. Never commit database dumps, customer records, service-role keys, database passwords, or recovery tokens to Git.

## 6. Android app

The Android app is a lightweight WebView shortcut that opens the cloud-hosted Admin CRM; it is not a standalone offline CRM. It needs an internet connection to load and use the CRM. Losing or uninstalling it does not delete cloud leads. The app manifest disables Android app-data backup, so do not rely on phone-to-phone app restore for CRM records or login state. If the APK is unavailable, use the Admin CRM browser link above on any device; the app can be rebuilt from the GitHub Actions workflow. Sign in again on a replacement device using the existing admin account.

## 7. Scheduled encrypted database backup (live run pending)

The GitHub Actions workflow `.github/workflows/supabase-backup.yml` is scheduled every Sunday at 02:17 UTC (07:47 India time) and can also be started manually. It pins Supabase CLI to version `3.8.0`, exports database roles, schema, data, and the `supabase_migrations` schema/data history (excluding the listed vector/analytics bucket tables), records a UTC manifest and CLI version, creates SHA-256 checksums for archive members, encrypts the archive with AES-256, decrypts and verifies every member before upload, and retains the encrypted artifact for 90 days. The CLI dump excludes Supabase-managed schemas such as `auth` and `storage`; it therefore does not include `auth.users`, Storage metadata, or uploaded Storage object files. The CLI's `db dump` command does not prompt for confirmation.

**Secret readiness (owner-confirmed 2 January 2027):** The project owner has confirmed that both required GitHub Actions secrets, `SUPABASE_DB_URL` and `BACKUP_ENCRYPTION_PASSPHRASE`, are already available. Their values are not inspected or reproduced in this guide. Keep both values private; never paste them into chat or commit them to Git.

The workflow source and static CI safeguards are implemented, but a successful live backup run and encrypted artifact have not yet been verified. Do not describe the backup as operational until a real run succeeds and its artifact and checksum are confirmed. The owner does not need to add or resend these two secrets based on the current evidence.

The repository is currently public. The workflow uploads only the AES-256 encrypted archive, never the plaintext SQL files. Anyone may be able to download a public-repository Actions artifact, so encryption and a strong secret passphrase are essential. Making the repository private is recommended for source-code privacy too.

**Coverage limitation:** The Supabase CLI dump excludes managed schemas such as `auth` and `storage`; it does not include Auth user records (`auth.users`), Storage metadata, or uploaded Storage object files. These require separate recovery procedures. Custom policies/triggers added to managed-schema tables, Auth/SMTP/OAuth provider settings, JWT/API configuration, Vault secrets, Edge Function deployments/secrets, and other dashboard settings also need separate recovery. Keep this repository's source code and Edge Function code backed up separately. This workflow is a database recovery layer, not a one-click full-project clone.


## 8. Cloudflare website deployment

The repository includes an automated Cloudflare deployment workflow at `.github/workflows/deploy-cloudflare.yml`. The latest confirmed production deployment is run #24, successful on 1 January 2027 at commit `c2f3745e3028126e31e10fa4053ed730efc82e3a`. Subsequent merged changes recorded through 2 January 2027 were workflow or recovery-documentation changes, not public website asset changes. The current public website and CRM entry pages continue to be checked by the scheduled Live Availability workflow. This deployment evidence supersedes the older missing-credentials snapshot in Section 11. Do not assume a later source change is live until a successful deployment run and live check confirm it.

## 9. Restore procedure (for an emergency, on a separate project first)

The scheduled backup workflow produces five SQL files inside an encrypted archive: `roles.sql`, `schema.sql`, `data.sql`, `history_schema.sql`, and `history_data.sql`, plus a manifest, CLI version, and member checksums. It is intentionally not an automatic restore into production.

1. Download both files from the encrypted artifact named **supabase-encrypted-backup-[run_id]** in a successful **Encrypted Supabase database backup** GitHub Actions run: `supabase-backup.tar.gz.gpg` and its `supabase-backup.tar.gz.gpg.sha256` checksum file. Verify integrity before decrypting with `sha256sum --check supabase-backup.tar.gz.gpg.sha256` (on a trusted computer).
2. On a trusted computer, decrypt it using the exact passphrase stored in your password manager:
   `gpg --decrypt --output supabase-backup.tar.gz supabase-backup.tar.gz.gpg`
3. Extract the archive:
   `tar -xzf supabase-backup.tar.gz`
4. Create or select a separate empty Supabase recovery project. Do not experiment on the live production database.
5. Before restoring the schema, review the target project's default privileges. Supabase's current CLI restore guidance warns that a new project can grant broader default privileges than the source dump. For the `public` schema, run these statements on the empty recovery database before applying `schema.sql`:
   ```sql
   ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
   ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
   ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
   ```
   Apply equivalent privilege review for any other custom schema used by the app. Then use a trusted PostgreSQL client compatible with the Supabase database version, applying `roles.sql`, then `schema.sql`, then `data.sql` to the recovery database. Stop on the first SQL error; do not continue with a partially restored database. After the main database restore succeeds, restore the migration ledger in one transaction so a partial ledger cannot be left behind:
   ```bash
   psql --single-transaction --variable ON_ERROR_STOP=1 --file history_schema.sql --file history_data.sql --dbname "$RECOVERY_DB_URL"
   ```
   The workflow's manifest and `backup-files.sha256` document and verify the archive members; verify the outer encrypted archive checksum before decrypting. Review any extension, role, ownership, or grant errors; do not ignore them.
6. **Recover custom objects in Supabase-managed schemas.** The CLI dump omits managed `auth` and `storage` schemas, including custom triggers/RLS policies added there. On a trusted workstation with the Supabase CLI configured for the source project, use the documented remote schema-diff procedure to capture customizations (for the default `pg-delta` engine):
   ```bash
   supabase link --project-ref "$SOURCE_PROJECT_REF"
   supabase db diff --remote > managed-schema-customizations.sql
   ```
   Review this SQL carefully, remove any platform-managed objects or secrets, and apply only the required customizations to the separate recovery project. Do not blindly replay it or run it against production. Restore Auth users/configuration, Storage buckets and object binaries, Vault secrets, Edge Function deployments/secrets, and dashboard/provider settings using their separate supported recovery processes.
7. Verify table counts, RLS policies, functions, triggers, auth access, and application connectivity in the recovery project before changing any live application configuration.


A database dump alone is not a complete Supabase project restore: authentication users/configuration, Storage object files, Edge Function secrets/deployments, Auth/SMTP settings, OAuth providers, DNS/domains, and other dashboard settings may need separate recovery. Keep the source repository and a secure inventory of project configuration/recovery methods separately. Never overwrite the live database as a test.

Official Supabase backup and restore guide: https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore


## 10. Migration-history recovery warning (verified 1 January 2027)

The production database currently records 16 applied migrations, while the GitHub repository contains three SQL migration files. The other 13 migration source files were not found in the repository's commit history during the recovery audit. The live database schema and security policies were inspected directly, but that inspection is not a substitute for the original migration scripts.

**Do not reset the production database, run a fresh-project migration replay, or assume this repository can rebuild the current database from its migration folder alone.** Before attempting a disaster recovery onto a new Supabase project, first create and review a complete schema baseline/recovery package from the live project, including tables, constraints, indexes, RLS policies, grants, functions, triggers, extensions, and required private configuration. Test that package on a separate empty recovery project and compare the result before switching any application configuration.

The three migration files currently tracked in GitHub are:
- `20261231173510_revoke_legacy_public_partner_table_access.sql`
- `20261231191906_grant_lead_status_column_update.sql`
- `20261231203230_make_crm_role_rpc_security_invoker.sql`

The production migration ledger also contains two entries with the same migration name, `grant_lead_status_column_update`, under versions `20261231191805` and `20261231191906`. Preserve the ledger as-is until a reviewed reconciliation plan is prepared; do not delete migration records merely to make the list look tidy.

The current CRM has one enabled administrator and zero partner accounts. Partner assignment and partner-side access are therefore not yet operationally proven with a real partner account. No test partner or customer lead was created as part of this audit.


## 11. Backup artifact and account-readiness audit (2027-01-01)

The GitHub Actions artifact list was checked on 2027-01-01. The 11 visible artifacts were all named `Hyderabad-West-Zone-CRM-debug` (Android debug APK builds). No Supabase database backup artifact was present. Therefore, the scheduled encrypted backup workflow has not been verified as operational and there is no evidence of a retrievable encrypted database backup artifact.

The latest workflow run list also shows the most recent Cloudflare deployment attempt failed on 2026-12-31, while the latest Site checks passed. The latest known deployment failure was caused by missing `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`; do not treat successful static checks or a live availability smoke test as proof that the latest commit was deployed.

Current production account counts checked on 2027-01-01:
- Leads: 8
- Enabled admins: 1
- Enabled private partners: 0
- Enabled legacy public partners: 0

No customer leads, partner records, or Auth users were created or changed during this audit. A partner workflow test cannot be completed until an authorized partner account exists.

Before calling backup operational, configure `SUPABASE_DB_URL` and `BACKUP_ENCRYPTION_PASSPHRASE` in GitHub Actions Secrets, run the workflow manually, confirm a successful run, verify that the encrypted artifact exists and is downloadable by an authorized recovery operator, and document the passphrase escrow/retrieval procedure. The repository is public, so do not place plaintext secrets or unencrypted dumps in the repository or artifacts.


## 12. CRM role RPC security hardening (verified 1 January 2027)

The public `crm_current_role()` RPC was changed from `SECURITY DEFINER` to `SECURITY INVOKER`. The function uses an empty search path and reads only the caller's own enabled row from `private.crm_admins` or `private.crm_partners`. Authenticated users have schema usage and SELECT privileges on those two private tables; existing row-level security policies restrict each user to their own enabled row. PUBLIC execute was revoked and execution is granted to authenticated and service_role. The change was applied as migration `20261231203230_make_crm_role_rpc_security_invoker` and its SQL file is tracked in GitHub.

After the change, the Supabase security checks no longer reported the earlier warning for an authenticated SECURITY DEFINER CRM role function. The leaked-password protection warning remains; it must be enabled in the Supabase Auth dashboard when available. No customer lead or partner account was created for this change.


## 15. Security and migration follow-up (verified 1 January 2027)

A follow-up security migration, `20261231203230_make_crm_role_rpc_security_invoker.sql`, is now applied to production and tracked in GitHub. It changes `public.crm_current_role()` to `SECURITY INVOKER`, grants authenticated users read access to the two private CRM access tables (which retain their existing row-level security policies), and limits function execution to authenticated and service_role. The Supabase security advisor no longer reports the prior authenticated SECURITY DEFINER warning. The remaining warning at the time of this check is that leaked-password protection is disabled in Supabase Auth; this is a Dashboard Auth setting and was not changed.

The production migration ledger now contains 16 entries. Three migration source files are tracked in the repository, including the security-invoker migration. The earlier statement in Section 10 that only two migration files were tracked remains an accurate historical audit snapshot as of its stated check, not the current count. The two historical duplicate migration ledger entries remain untouched.

## 13. Public lead intake Edge Function (verified 1 January 2027)

The production `submit-property-lead` Edge Function is now version 4 and its deployed source is tracked at `supabase/functions/submit-property-lead/index.ts`. Browser requests are restricted to the current Cloudflare Workers website origin rather than wildcard CORS. The function still validates required fields and consent, rejects oversized or malformed payloads, uses the private phone-based rate limiter, and writes leads through the server-side service-role key. No lead records were created during this change; the production lead count remained 8 after deployment.

No production lead, partner, or Auth user records were created or modified during this follow-up. The existing partner workflow still has no enabled partner account, so real partner sign-in and assignment remain unverified. The encrypted-backup, Cloudflare deployment, and privately signed APK workflows still depend on their documented GitHub Actions secrets; do not treat their workflows as operational until a successful run and artifact/deployment are verified.


## 14. Partner administration Edge Function (verified 1 January 2027)

The production `crm-partner-admin` Edge Function is version 6. Its deployed source is tracked at `supabase/functions/crm-partner-admin/index.ts`. Browser CORS is restricted to the current Cloudflare Workers website origin. The function independently validates the Supabase access token, checks the caller's active `admin` role through `crm_current_role()`, and only then uses server-side service credentials for partner invitations, activation/deactivation, listing, and lead assignment. No partner or Auth user records were created or modified during the source tracking and CORS hardening work.


## 16. Migration source inventory refresh (verified 1 January 2027)

A fresh GitHub repository inventory on 1 January 2027 found **7 SQL migration files** currently tracked under `supabase/migrations/` (the earlier three-file count in Sections 10–11 is a historical snapshot, not the current repository count):

- `20261231173510_revoke_legacy_public_partner_table_access.sql`
- `20261231191906_grant_lead_status_column_update.sql`
- `20261231203230_make_crm_role_rpc_security_invoker.sql`
- `20270101042330_allow_crm_lead_status_updates.sql`
- `20270101043034_restore_invoker_security_for_crm_role_lookup.sql`
- `20270101043442_enforce_required_property_lead_fields.sql`
- `20270101043500_secure_crm_current_role_lookup.sql`

This inventory does not establish that the repository contains the complete historical migration chain. Keep the production database and its migration ledger untouched. Before disaster recovery or a fresh-project replay, prepare and test a complete schema/security baseline as described in Section 10.

## 17. Latest production and repository verification (2027-01-01)

A fresh Supabase project check confirms the production project `fhuqxvwgilujsomvhghc` is `ACTIVE_HEALTHY`, running PostgreSQL 17.12 in the ap-south-1 region. The production migration ledger now contains **20 applied entries**. A fresh GitHub directory listing confirms **7 SQL migration files** are tracked under `supabase/migrations/`. The repository therefore still does not contain the complete historical migration chain; the missing migration source history must be reconstructed and reviewed from the live schema before any new-project replay. Do not reset or replay migrations against production.

The current Supabase issue scan (warning severity and above) returned one warning: leaked-password protection is disabled in Supabase Auth. Security, performance, and health checks all reported complete. This warning remains an account/dashboard setting and was not changed during this audit.

GitHub Site Checks **#211** passed on commit `c8adb725db1b5f2833b761940172ef676671ad55`. The workflow now explicitly validates that both GPG encryption and the pre-upload decryption check feed the backup passphrase through standard input using `--passphrase-fd 0`, in addition to verifying the SHA-256 checksum and required encrypted artifact paths. This is a static CI validation only; it does **not** prove that a live Supabase database backup has been created.

Operational blockers remain unchanged:
- Encrypted database backup requires the `SUPABASE_DB_URL` and `BACKUP_ENCRYPTION_PASSPHRASE` GitHub Actions secrets, followed by a successful manual workflow run and artifact verification.
- Cloudflare deployment requires `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, followed by a successful deploy and live verification.
- A privately signed release APK requires `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD`. A debug APK build is not a substitute for the signed private release.
- Real Partner CRM access remains unverified until an authorized partner account exists.

No customer lead, partner account, or Auth user was created or modified for these checks.


## 18. Read-only live schema and access-control inventory (verified 1 January 2027)

A direct, read-only catalog inspection of production was completed after the Section 17 audit. This records the live database shape as a recovery reference; it is not a generated restore script and does not replace a complete database dump archive.

### Tables and key columns

- public.property_leads: lead identity, creation timestamp, name, phone, intent, property category, preferred location, budget, optional size requirement, buying timeline, site-visit preference, optional notes, consent, lead status, and optional assigned partner UUID.
- public.crm_partners: legacy public partner access table containing user UUID, enabled flag, and creation timestamp. Its own-row SELECT policy remains present; current partner administration uses the private table.
- private.crm_admins and private.crm_partners: user UUID, enabled flag, and creation timestamp; both reference auth.users(id) with cascade delete.
- private.property_lead_rate_limit_secret: singleton boolean and secret bytea. The secret value was not queried or copied into this document.
- private.property_lead_rate_limits: phone hash bytea, window start timestamp, and request count.

### Constraints and indexes

The live catalog confirms primary/foreign keys for the tables above; the assigned-partner foreign key points to private.crm_partners(user_id) with ON DELETE SET NULL. Lead checks enforce nonblank intent, property category, preferred location, budget, buying timeline and site-visit preference; consent must be true; full name length is 2–100 characters; phone must match the configured Indian mobile pattern; notes are limited to 2,000 characters; and lead status is restricted to the supported workflow values. Rate-limit checks enforce a true singleton key and positive request count.

The live indexes include primary-key indexes for all keyed tables, property_leads_created_at_idx, property_leads_status_created_at_idx, and property_leads_assigned_partner_id_idx. The latter supports partner lead filtering and is intentionally retained.

### Row-level security policies

- private.crm_admins: authenticated users can SELECT only their own enabled membership row.
- private.crm_partners: authenticated users can SELECT only their own enabled membership row.
- public.crm_partners: authenticated users can SELECT only their own enabled row.
- public.property_leads: SELECT and UPDATE are restricted to an enabled Admin or an enabled Partner assigned to that lead. The UPDATE policy has both USING and WITH CHECK predicates.

RLS is enabled on the private rate-limit tables; they have no direct client-facing policies. Do not add broad client policies to make these tables easier to inspect.

### Database functions

The live catalog contains these application functions:
- public.consume_property_lead_rate_limit(text): SECURITY DEFINER, empty search path; hashes the phone using the private secret and enforces the 15-minute request window.
- public.crm_admin_assign_lead(uuid, uuid): SECURITY DEFINER, empty search path; requires service_role and validates an enabled partner before assignment.
- public.crm_admin_manage_partner(text, uuid, boolean): SECURITY DEFINER, empty search path; requires service_role for partner listing, upsert, and enable/disable operations.
- public.crm_current_role(): SECURITY INVOKER, empty search path; resolves only the caller's enabled Admin/Partner membership.

The catalog query found no user-defined triggers on the inspected public and private tables. Function execute grants, table grants, extension dependencies and Supabase-managed Auth/Storage configuration still need to be included in a future complete recovery package and tested on a separate empty project.

**Recovery safety:** Do not copy the private rate-limit secret into Git, do not treat this inventory as a migration baseline, and do not execute reconstructed DDL against production. A future baseline must be generated from a complete schema dump, reviewed for role/grant/extension dependencies, and tested on a separate recovery project before it is considered restorable.


### RLS flags, grants and extensions (same read-only audit)

RLS is enabled on all six inspected application tables: public.property_leads, public.crm_partners, private.crm_admins, private.crm_partners, private.property_lead_rate_limit_secret, and private.property_lead_rate_limits. FORCE ROW LEVEL SECURITY is not enabled. The two private rate-limit tables have only owner-level table ACLs; the private CRM membership tables grant authenticated SELECT, which remains constrained by their own-row RLS policies. public.property_leads grants authenticated SELECT and service_role table privileges; authenticated status updates are column-scoped as verified in the permissions audit. The public legacy partner table grants authenticated SELECT and service_role privileges, with own-row RLS. The three service-only administrative/rate-limit functions grant EXECUTE only to service_role and postgres; crm_current_role grants EXECUTE to authenticated, service_role and postgres. PUBLIC does not have EXECUTE on these functions.

The extension catalog also lists pgcrypto 1.3 and uuid-ossp 1.1 in the extensions schema, pg_stat_statements 1.11 in extensions, plpgsql 1.0 in pg_catalog, and supabase_vault 0.3.2 in vault. Extension ownership, Vault contents, and managed-schema objects require separate recovery treatment; no Vault secret values were queried.


## 19. Latest Actions and artifact recheck (verified 1 January 2027)

A fresh repository Actions audit confirms Site Checks runs #212, #213, and #214 all completed successfully. Run #214 passed on commit c184fd2c9bcb6a21e09918119b1e56903bc13e88, which contains the read-only schema, RLS, grants, and extension inventory added in Section 18. This validates the repository's static checks; it does not establish that a production deployment, database backup, or signed APK was completed.

The current visible repository artifact list contains 12 non-expired Android debug APK artifacts and no encrypted Supabase database backup artifact or privately signed release APK artifact. The newest debug artifact is the previously audited build; no new release-signing evidence was found. The latest recorded Cloudflare deployment attempts #19 and #20 failed because the required deployment credentials were absent. The latest confirmed live website/CRM smoke test remains Live Availability #30 on commit 34b1f253729ccba1a2c28d0f418984a7ad6d6480; it passed at that commit, not at the later documentation commits.

The Supabase project remains ACTIVE_HEALTHY. A fresh warning-level issue scan still reports only leaked-password protection disabled; security, performance, and health checks completed. The documented operational blockers and required GitHub Actions secret names in Section 17 remain applicable. No secrets were accessed, and no production data or account records were changed during this recheck.


## 20. Supabase operational log review (verified 1 January 2027)

A read-only review of the available recent Supabase unified logs found the following request outcomes in the returned log window:

- Edge Function requests: 38 HTTP 200 responses and 8 HTTP 201 responses. The 201 responses are consistent with successful lead-creation responses; the existing lead-table audit remains the authoritative stored-record count.
- Edge Function requests: 26 HTTP 403 responses. The sampled request was an OPTIONS preflight from an untrusted origin to crm-partner-admin, matching the intended origin-deny behavior already confirmed by Live Availability #30.
- Edge gateway requests: 2 HTTP 400 responses were failed password-grant attempts with invalid credentials. No credential value was logged in this review. Do not interpret these as successful CRM logins.
- Edge gateway requests: 4 HTTP 404 responses were Supabase management API collation-check requests, not public website or CRM route failures.
- The function logs sampled in this window showed normal shutdown events; no function runtime exception was identified in the inspected records.

The PostgREST startup logs also emit a deprecation warning: the configured jwt-role-claim-key uses legacy JSPath syntax and should be migrated to the current JSONPath syntax before a future PostgREST upgrade removes JSPath support. This is a Supabase-managed project configuration item, not a database SQL migration. It was not changed because the available project tools do not expose the corresponding API configuration control; changing JWT role-claim parsing without a supported config interface and verification could break authentication. Track this as a compatibility follow-up, not as a confirmed production outage.

This log review is observational only. No lead, user, password, or configuration was changed. The sampled log window is not a full historical audit and does not prove all future requests will succeed.


## 21. Follow-up verification (1 January 2027)

- Site Checks run #216 passed on commit `30f1d6261200a1b7e0e03f853fd2877c0789f5a7`. The `validate-static-site` job completed successfully, including inline JavaScript syntax validation and website/CRM privacy/security-header validation.
- A fresh read-only production lead-status query returned 8 total rows: 7 `new` and 1 `verified`. All 8 currently have `assigned_partner_id` NULL. The verified status count is not a claim that all leads have been phone-verified; the CRM's verified meaning remains manual phone/WhatsApp confirmation.
- The production table currently exposes the following columns: `id`, `created_at`, `full_name`, `phone`, `intent`, `property_category`, `preferred_location`, `budget`, `size_requirement`, `buying_timeline`, `site_visit_preference`, `notes`, `consent`, `lead_status`, and `assigned_partner_id`. The attempted read-only query for a `phone_verified_at` column failed because that column does not exist; no schema change was made. Use the existing `lead_status` workflow rather than assuming a separate verification timestamp.
- No production records were modified during this audit. Partner assignment remains untested because no partner membership rows exist.



## 22. Current implementation and workflow verification (verified 2 January 2027)

This section supersedes older workflow-run snapshots above where they conflict with newer evidence. It does not mark account-dependent features as complete without a successful operational test.

### Website and CRM availability
- The public website, Admin CRM, Partner portal, legal pages, robots policy, sitemap, private-source-file blocking, and Edge Function CORS allow/deny checks are covered by the scheduled Live Availability workflow.
- Live Availability run #57 completed successfully on 2 January 2027. The workflow performs HTTP smoke checks against the deployed website and both CRM entry pages, and checks that untrusted origins are denied by both Edge Functions.
- The latest confirmed Cloudflare production deployment is run #24, successful on 1 January 2027 at commit `c2f3745e3028126e31e10fa4053ed730efc82e3a`. Later merged changes through 2 January 2027 affected migration/workflow files rather than the website asset paths watched by the deployment workflow. The website asset source therefore remained unchanged after that deployment.

### Source and Android workflow checks
- Site Checks run #233 passed on 2 January 2027 at commit `8db56a2b04ba98d1e53ea1f8fa289cebb0b5dd5f`.
- Android build run #16 completed successfully on the same commit. The Android security audit and signing-secret configuration validation passed, and a debug APK was built and uploaded.
- The debug APK artifact is named `Hyderabad-West-Zone-CRM-debug`, artifact ID `18445218060`, and expires on 1 February 2027. It is not a privately signed release APK.
- To produce an updatable private release APK, configure all four repository Actions secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD`. Keep the keystore and passwords private; never paste them into chat or commit them to Git. Preserve the same signing key for future app updates.

### Backup and disaster recovery
- The encrypted backup workflow is present and validates that a database dump can be encrypted, decrypted, and checksum-checked before upload. A successful backup artifact and a restore into a separate recovery project have not been verified in this update.
- Required Actions secrets remain `SUPABASE_DB_URL` and `BACKUP_ENCRYPTION_PASSPHRASE`. Never expose either value in repository files or chat. Store the passphrase separately and securely; losing it makes the encrypted archive unusable.
- A successful encrypted archive is not by itself proof of full Supabase project recovery. Auth users, Storage object binaries, provider settings, Edge Function secrets/deployments, and managed Supabase configuration need separate recovery treatment. Test restoration only in a separate project; do not reset or replay reconstructed migrations against production.

### Supabase Auth security setting
- The last recorded Supabase security scan reports leaked-password protection disabled. This is a dashboard-level Auth setting and must not be described as fixed until it is enabled and rechecked in the Supabase Auth dashboard.

### Owner access and account safety
- The website and CRM are cloud-hosted; use the public website URL for customers and the protected `/crm.html` route for Admin sign-in.
- Keep the registered admin email secure and enable two-factor authentication on GitHub, Cloudflare, and Supabase where available.
- Do not share admin passwords, access tokens, database URLs, signing keys, recovery codes, or backup passphrases.



## 23. Supabase and repository state recheck (2 January 2027)

This section records a fresh read-only check and supersedes older counts where they differ.

### Production project
- Supabase project `fhuqxvwgilujsomvhghc` is currently `ACTIVE_HEALTHY`, region `ap-south-1`, PostgreSQL 17.
- Two Edge Functions are active: `submit-property-lead` version 4 (JWT verification disabled intentionally because the public lead form is unauthenticated and validates requests inside the function) and `crm-partner-admin` version 7 (JWT verification enabled).
- The production migration history currently contains 23 entries. The repository's `supabase/migrations` directory currently contains 10 SQL files. Therefore, 13 production migration definitions are not represented as individual migration files in the repository. Do not treat the repository as a complete fresh-project rebuild source. Do not reset production or replay the partial migration directory. A carefully reviewed schema baseline and separate recovery-project test are still needed.

### Latest GitHub validation
- Site Checks run #235 passed on main commit `9dd9c94ffba2a0b18d4dc6cb2d5c34db4c38395d` after the Recovery Guide update.
- Live Availability run #57 passed. This is a successful HTTP/CORS smoke check, not an authenticated end-to-end test of Admin or Partner sign-in, lead creation, assignment, or CRM updates.

### Current Supabase advisor findings
- Security advisor: leaked-password protection remains disabled. Enable it in Supabase Dashboard → Authentication → Security and then rerun the security advisor. Until that check passes, do not mark this item resolved.
- Security advisor also reports two private rate-limit tables with RLS enabled and no policies. These tables are intentionally not exposed to client roles; do not add broad client policies merely to silence the informational lint. Confirm grants remain restricted to trusted server-side roles.
- Performance advisor reports `property_leads_assigned_partner_id_idx` as unused at the time of the scan. Keep it for now unless query workload evidence supports removal; partner assignment and filtering may rely on it as usage grows.
- Health advisor returned no findings at the time of this check.

### Backup and release evidence
- No successful encrypted Supabase backup artifact or separate-project restore was verified in this check. The backup workflow remains dependent on `SUPABASE_DB_URL` and `BACKUP_ENCRYPTION_PASSPHRASE`.
- No privately signed Android release artifact was verified. The latest confirmed Android workflow produced a debug APK only. A release requires all four Android signing secrets and a consistent private signing key.
- These are account-dependent operational items, not source-code validation failures. Never paste credentials or secret values into chat.


## 24. Security workflow and recovery documentation update (verified 2 January 2027)

- PR #14 pinned the external GitHub Actions used by the main workflows to verified commit SHAs.
- PR #15 pinned the Supabase CLI to version 3.8.0 for reproducible database exports.
- PR #16 pinned the remaining `actions/checkout` reference in `.github/workflows/backup-workflow-check.yml` to verified commit `11d5960a326750d5838078e36cf38b85af677262`. The Python regression check now rejects a return to the mutable `@v4` tag.
- PR #16 merged as commit `53b0fea54b68ac9e1637f19f1ff0bd5649146627`. Its Backup workflow checks and Site checks both passed on the pull request; the corresponding main-branch push checks also passed (runs #53260336982 and #53260337113).
- The owner has confirmed that `SUPABASE_DB_URL` and `BACKUP_ENCRYPTION_PASSPHRASE` are already available. Do not request these values again or expose them in chat.
- A successful scheduled encrypted backup artifact and a separate-project restore have not yet been verified. The next scheduled run is Sunday 3 January 2027 at 02:17 UTC (07:47 India time). Confirm the run, artifact files, and SHA-256 checksum before describing database backup as operational.
- No production database records, account credentials, or secrets were changed by PR #16.


## 25. Supabase API key transition status (verified 2 January 2027)

The public website, Admin CRM, and Partner portal now use the project's modern `sb_publishable_` API key for browser-side Supabase requests. This key is intended for public clients and is not a substitute for row-level security; the existing RLS policies remain the access boundary.

The deployed Edge Functions now prefer the injected `SUPABASE_SECRET_KEYS.default` and `SUPABASE_PUBLISHABLE_KEYS.default` values for privileged database operations and caller/session validation, with a legacy environment-variable fallback retained for compatibility. Production deployments were confirmed as `submit-property-lead` v5 and `crm-partner-admin` v8 on 2 January 2027. The project still retains legacy keys; do not disable or rotate them until every consumer has been migrated and verified. Never put a Supabase secret key or service-role key in website, CRM, partner, Android, or other client-side code.

Supabase's published migration guide says legacy `anon` and `service_role` keys are being deprecated in early 2027, and recommends migrating clients to publishable and server-side consumers to secret keys. Treat this as a planned compatibility task: first migrate and verify the Edge Function server-side key usage using the supported secret-key mechanism, then verify public lead submission, CRM authentication/authorization, and partner access before considering legacy-key deactivation. The browser-side publishable-key migration and server-side Edge Function preference migration are deployed. End-to-end verification and legacy-key retirement remain pending.

Reference: https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys


## 26. Edge Function API-key migration deployment record (2 January 2027)

- PR #18 merged as commit `189dce0fc729f9bca48b900c397046848b1c19d6`. It updates both Edge Function sources to prefer the modern named key environment variables while retaining legacy fallback.
- Supabase production deployment confirmed: `submit-property-lead` v5 (`verify_jwt=false`, intentionally public and internally validated) and `crm-partner-admin` v8 (`verify_jwt=true`, preserving authenticated caller JWT validation).
- GitHub Backup Workflow Checks and Site Checks passed on the PR commit before merge.
- Runtime logs confirm the new function versions are active and OPTIONS preflight responses are being served. This does not by itself prove a full lead insert or authenticated CRM action; no test lead or partner was created as part of this deployment.
- Legacy API keys have not been deactivated. Complete a non-duplicating end-to-end validation of public lead submission and authenticated Admin CRM/Partner workflows before considering legacy-key retirement.


## 27. Read-only production CRM data and RLS snapshot (2 January 2027)

A read-only SQL check against the production database confirmed the following counts at the time of inspection:

- Property leads: 8 total; 7 with status `new`, 1 with status `verified`; all 8 are unassigned to a partner. The `verified` label represents the existing manual workflow, not OTP or phone verification.
- CRM access memberships: 1 enabled admin; 0 partner memberships.
- Property listings: 0 rows, so the public website currently has no database-backed listings to display.
- Row-level security is enabled on `public.property_leads`, `public.property_listings`, `private.crm_admins`, and `private.crm_partners`.
- The inspected policies provide authenticated CRM users with authorized lead SELECT/UPDATE access, admins with listing management, public anonymous SELECT only for published listings, and each CRM member with read access to their own access row.

- Privileged RPC metadata was also checked: `crm_current_role` is `SECURITY INVOKER`; `consume_property_lead_rate_limit`, `crm_admin_assign_lead`, and `crm_admin_manage_partner` are `SECURITY DEFINER`, each with an empty `search_path` and EXECUTE granted only to `postgres` and `service_role` (not `anon` or `authenticated`).

This was a read-only inspection: no lead, partner, or property record was created, edited, assigned, or deleted. Counts are a dated snapshot and may change as the business operates. A complete partner workflow test remains unavailable because there are no partner memberships; public lead submission still requires a safe end-to-end verification that does not leave a test enquiry in production.
