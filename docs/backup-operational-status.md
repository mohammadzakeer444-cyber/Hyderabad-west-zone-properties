# Encrypted backup operational status

Last repository workflow update: 2 January 2027.

## Implemented in the repository

- `.github/workflows/supabase-backup.yml` runs weekly on Sunday at 02:17 UTC (07:47 India time) and supports manual dispatch from GitHub Actions.
- The workflow uses the `SUPABASE_DB_URL` and `BACKUP_ENCRYPTION_PASSPHRASE` repository Actions secrets.
- It exports database roles, schema, data, and the `supabase_migrations` history schema/data. Supabase-managed `auth` and `storage` schemas and extension-managed schemas are excluded by the CLI.
- It creates a manifest and member checksums, encrypts the archive using GPG AES-256, decrypts and validates the archive and its internal checksums before upload, then uploads only the encrypted archive and its outer checksum for 90 days.
- Plaintext dump and verification files are removed by an exit cleanup trap.
- The GitHub Actions step summary records the run ID, source commit, and encrypted archive SHA-256 without printing secret values.
- PR #10 merged as `a7f1cdc283ef67b773ad2a2ec378e1a71d7c1676`.
- PR #11 added static regression checks for the backup safeguards. Both Backup workflow checks and Site checks passed before PR #11 merged as `2d6d2301915d3ba2833233a827d74c73cb6cbcda`.

## Secret readiness

The project owner has confirmed that both required backup secrets are already available in GitHub Actions. Their values must remain private and must never be copied into repository files, issues, logs, or chat. The CI regression checks do not read or validate secret values.

## Operational evidence still required

A successful encrypted backup artifact has not yet been verified. Static CI passing proves only that the workflow source contains the expected safeguards; it does not prove that the Supabase connection, database export, encryption, or artifact upload has succeeded.

After the scheduled workflow run, verify all of the following from the actual run:
1. The backup job completed with conclusion `success`.
2. The artifact named `supabase-encrypted-backup-[run_id]` exists.
3. It contains `supabase-backup.tar.gz.gpg` and `supabase-backup.tar.gz.gpg.sha256` only.
4. The Actions summary records the run ID, source commit, and archive SHA-256.
5. The artifact can be downloaded by an authorized recovery operator and its outer checksum verified.

A separate-project restore test is still required before describing database recovery as proven. Never test restore against the production database.

## Scope limitations

This is a logical database backup layer, not a complete Supabase project clone. It does not include Auth users/configuration, Storage object binaries, Vault secret values, Edge Function secrets/deployments, or provider/dashboard settings. The archive also cannot replace a complete reviewed schema baseline and restore test for a new Supabase project.

Do not claim the backup is operational until a real successful artifact exists and is verified. Do not claim full disaster recovery until a separate-project restore and required managed-service recovery steps are tested.
