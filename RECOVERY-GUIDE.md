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

Important: this CSV is a copy of lead rows only. It is not a full Supabase database backup and does not include authentication accounts, project settings, Edge Functions, or database schema. The CRM currently has no CSV restore/import button.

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

The Android app is an optional shortcut to the cloud CRM. Losing or uninstalling it does not delete cloud leads. If the APK is unavailable, use the Admin CRM browser link above; the app can be rebuilt from the private GitHub Actions workflow.