# Backup & Restore Guide

## 1. Backup Schedule & Retention

- **DynamoDB**: Automated weekly on-demand backups via AWS Backup every **Sunday at 18:00 UTC** (Monday 02:00 AM SGT, low-traffic window).
- **Retention**: Latest **8 weekly recovery points** (`delete_after = 56` days).
- **Notifications**: SNS topic `a-blessed-beginning-prod-backup-notifications` sends alerts on `BACKUP_JOB_COMPLETED`, `BACKUP_JOB_FAILED`, `RESTORE_JOB_COMPLETED`, and `RESTORE_JOB_FAILED`.
- **S3 Buckets**: Versioning is enabled on `static_site`, `public_media`, `private_uploads`, `family_archive`, and `terraform_state`.
- **Offline Archive**: Run `scripts/export-family-archive.ps1` periodically to download a local copy of DynamoDB JSON and S3 media.

## 2. Recovery Limitations

- Weekly backups have an **RPO (Recovery Point Objective) of up to 7 days**. Any RSVPs, guestbook entries, or memory updates created after the latest Sunday backup could be lost in a catastrophic DynamoDB failure unless Point-in-Time Recovery (PITR) is explicitly enabled (disabled by default to minimize cost).

## 3. Restoration & Verification Procedure

Never overwrite the live table blindly. Restore to a verification table first:

```powershell
./scripts/restore-dynamodb-backup.ps1 -Region ap-southeast-1
```

Once `aws backup describe-restore-job` reports `COMPLETED`:
1. Inspect item counts in `a-blessed-beginning-prod-restore-verify` using `aws dynamodb scan --select COUNT`.
2. Verify sample RSVP, guestbook, and memory records.
3. Delete the verification table after confirming integrity, or swap/reconcile data as needed.
