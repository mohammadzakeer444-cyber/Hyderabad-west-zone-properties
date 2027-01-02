from pathlib import Path
import sys

workflow = Path(".github/workflows/supabase-backup.yml").read_text(encoding="utf-8")
check_workflow = Path(".github/workflows/backup-workflow-check.yml").read_text(encoding="utf-8")
errors = []

required = [
    "SUPABASE_DB_URL: ${{ secrets.SUPABASE_DB_URL }}",
    "version: 3.8.0",
    "BACKUP_ENCRYPTION_PASSPHRASE: ${{ secrets.BACKUP_ENCRYPTION_PASSPHRASE }}",
    "printf '%s\\n' \"$BACKUP_ENCRYPTION_PASSPHRASE\" | gpg",
    "--passphrase-fd 0",
    "--cipher-algo AES256",
    "sha256sum --check backup-files.sha256",
    "sha256sum --check supabase-backup.tar.gz.gpg.sha256",
    "## Encrypted Supabase backup prepared",
    'BACKUP_SHA256="$(cut -d \' \' -f 1 supabase-backup.tar.gz.gpg.sha256)"',
    "GITHUB_STEP_SUMMARY",
    "compression-level: 0",
    "retention-days: 90",
    "if-no-files-found: error",
]
for item in required:
    if item not in workflow:
        errors.append("Missing backup integrity control: " + item)

for item in [
    "trap cleanup EXIT",
    "rm -f roles.sql schema.sql data.sql",
    "history_schema.sql history_data.sql backup-manifest.txt supabase-cli-version.txt backup-files.sha256",
    "supabase-backup-verify.tar.gz",
    "tar -xzf supabase-backup-verify.tar.gz",
]:
    if item not in workflow:
        errors.append("Missing plaintext cleanup or archive verification control: " + item)

if "uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262" not in check_workflow:
    errors.append("Backup workflow check must pin actions/checkout to the verified commit SHA")
if "uses: actions/checkout@v4" in check_workflow:
    errors.append("Backup workflow check must not use the mutable checkout v4 tag")

if '--passphrase "$BACKUP_ENCRYPTION_PASSPHRASE"' in workflow:
    errors.append("Encryption passphrase must never appear as a GPG command-line argument")
if "echo \"$BACKUP_ENCRYPTION_PASSPHRASE\"" in workflow:
    errors.append("Encryption passphrase must never be printed to logs")
if "set -x" in workflow:
    errors.append("Shell tracing must not be enabled in the secret-handling workflow")

if errors:
    print("\\n".join(errors))
    sys.exit(1)

print("Encrypted backup workflow integrity, verification, action pinning, summary, retention and cleanup checks passed.")
