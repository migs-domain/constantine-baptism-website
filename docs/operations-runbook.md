# Operations Runbook

## 1. Monitoring & Alarms

CloudWatch alarms (`infrastructure/modules/monitoring`) publish to SNS topic `a-blessed-beginning-prod-ops-alerts`:
- **Lambda Errors** (`Errors >= 1` over 5 min) for all 5 services.
- **API Gateway 5XX** (`5XXError >= 1` over 5 min).
- **API Gateway High Latency** (`p95 > 2000ms` over 10 min).
- **DynamoDB Throttling** (`ThrottledRequests >= 1` over 5 min).

## 2. Common Errors & Troubleshooting

| Symptom | Likely Cause | Resolution |
| :--- | :--- | :--- |
| **403 Forbidden on `/admin/*` or `/family/letters`** | User not in Cognito `admins` or `family` group, or expired JWT | Add user to `admins` group via `aws cognito-idp admin-add-user-to-group` and re-sign in. |
| **409 Conflict on `POST /rsvp`** | Guest already submitted an RSVP with the same name | Direct guest to use the **Update Existing RSVP** tab. |
| **Guest upload fails with 403/CORS** | Origin not in `allowed_cors_origins` or presigned URL expired (>300s) | Verify `domain_name` in Terraform and retry upload. |
| **CloudFront serves stale page after deploy** | Edge cache not invalidated | Run `aws cloudfront create-invalidation --distribution-id <id> --paths "/*"`. |
| **Lambda 500 error** | Missing env var or DynamoDB permission | Inspect `/aws/lambda/a-blessed-beginning-prod-<service>` logs (14-day retention). |

## 3. Routine Maintenance

- Review pending guestbook & media moderation queues weekly during the invitation period.
- Confirm weekly Sunday AWS Backup completion email/SNS notification.
- Run `scripts/export-family-archive.ps1` after the baptism event for an offline family keepsake copy.
