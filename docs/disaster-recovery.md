# Disaster Recovery Plan

## 1. Recovery Priorities

1. **Tier 1 (Critical Family Data)**: DynamoDB (`rsvps`, `guestbook`, `memories`, `letters`) and S3 (`public_media`, `family_archive`).
2. **Tier 2 (Application & Infrastructure)**: Terraform IaC (`infrastructure/`), Backend Lambdas (`backend/`), Static Frontend (`frontend/`).

## 2. Recovery Procedures

- **Accidental DynamoDB Data Loss / Corruption**:
  1. Run `./scripts/restore-dynamodb-backup.ps1` to restore the latest weekly AWS Backup recovery point into `a-blessed-beginning-prod-restore-verify`.
  2. Verify data integrity in the restored table.
  3. Reconcile or cut over as needed.
- **Accidental S3 Object Deletion**:
  - All critical S3 buckets have **Versioning Enabled**. Recover deleted objects by removing the delete marker or restoring the prior version ID via AWS CLI / Console.
- **Complete Environment Rebuild**:
  - Re-run `terraform apply` from `infrastructure/environments/prod` (using remote state in the bootstrap S3 bucket), then re-run `frontend.yml` and `backend.yml` GitHub Actions workflows.

## 3. Recovery Testing Cadence

- Perform a quarterly restoration test using `scripts/restore-dynamodb-backup.ps1`, verify item counts, and delete the temporary verification table afterward.
