# Supabase database backup and restore runbook

## Scope

The GitHub Actions workflow `.github/workflows/supabase-backup.yml` creates an encrypted logical database backup, not a complete Supabase project backup.

Included: PostgreSQL roles, database schema and data, migration-history schema and data, manifest, CLI version, and SHA-256 checksums.

Not included: Auth user records/provider configuration, Storage object binaries, Vault secrets, Edge Function deployments or secrets, dashboard settings, custom domains, and third-party provider configuration.

A successful checksum is not proof of a successful project restore. A restore must be tested separately.

## Required recovery materials

Keep these separately and securely:
1. The downloaded encrypted GitHub Actions artifact (`supabase-backup-<run-id>`).
2. The exact `BACKUP_ENCRYPTION_PASSPHRASE` used for that run.
3. The destination Supabase project's database connection string.
4. Repository source and migration files.

Never commit the passphrase, database URL, decrypted SQL dumps, or private keys.

## Verify and decrypt

On a trusted machine with GPG and tar installed, use the downloaded archive path. Enter the passphrase only at the prompt; do not put it in shell history.

```bash
sha256sum --check supabase-backup.tar.gz.gpg.sha256
gpg --output supabase-backup.tar.gz --decrypt supabase-backup.tar.gz.gpg
mkdir restore-work
tar -xzf supabase-backup.tar.gz -C restore-work
cd restore-work
sha256sum --check backup-files.sha256
```

Check the manifest for the expected repository, run ID, source commit, and backup time.

## Restore to a separate clean Supabase project

1. Create or select a separate destination project. Do not overwrite production during the first restore test.
2. Review the SQL dumps and the Supabase CLI version recorded in `supabase-cli-version.txt`.
3. Set `SUPABASE_DB_URL` to the destination project's direct database connection string in the current shell. Keep it out of command history and logs.
4. Restore in this order, stopping on the first error:

```bash
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f roles.sql
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f schema.sql
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f history_schema.sql
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f data.sql
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f history_data.sql
```

Managed Supabase roles or extensions may be platform-controlled. Review restore errors rather than weakening permissions or skipping statements blindly. Use a compatible project and extension set.

## Post-restore validation

- Compare key table row counts and migration history with the source backup.
- Confirm expected RLS, policies, and grants are present.
- Separately test public website reads and authenticated Admin/Partner access.
- Reconfigure Auth providers, Storage, Edge Functions, secrets, and dashboard settings from separately maintained secure records.
- Complete a restore test in a non-production project before relying on this as disaster recovery.

## Operational status

Static workflow checks validate encryption, archive integrity checks, plaintext cleanup, and artifact retention. They do not prove required GitHub secrets are configured, a scheduled backup has completed, or a restore works. Mark backups operational only after an actual encrypted artifact exists and a restore test passes.
