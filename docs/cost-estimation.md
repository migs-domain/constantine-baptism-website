# Cost Estimation Methodology & Optimization

> **Important**: Exact monthly charges depend on actual traffic, storage growth, and AWS Pricing Calculator inputs at deployment time. Do not rely on guessed static figures; use the [AWS Pricing Calculator](https://calculator.aws/) with your expected traffic before finalizing production budgets.

## 1. Architecture Cost Profile (Serverless Pay-Per-Use)

Because the platform avoids always-running resources (no EC2, RDS, NAT Gateway, ALB, or ElastiCache), idle baseline cost is near zero, with AWS Free Tier covering most initial invitation traffic:

- **S3 (`static_site`, `public_media`, `private_uploads`, `family_archive`, `tfstate`)**: Billed per GB-month stored and PUT/GET requests. Lifecycle rules expire abandoned `pending/` uploads after 30 days, temporary `exports/` after 7 days, and transition `originals/` to `STANDARD_IA` after 90 days.
- **CloudFront**: Data transfer out + HTTPS requests.
  - **Price Class Comparison**:
    - `PriceClass_100`: US, Canada, Europe only (lowest cost, higher latency for Philippines/Asia guests).
    - `PriceClass_200` (**Selected**): Adds Asia-Pacific (including Singapore/Manila edge locations), Middle East, and Africa—optimal balance of fast loading for `ap-southeast-1` guests and low cost.
    - `PriceClass_All`: Adds South America & Australia (unnecessary unless guests are concentrated there).
- **API Gateway HTTP API & AWS Lambda (`arm64`)**: Billed per million requests and GB-seconds; `arm64` Graviton2 provides lower per-ms cost than `x86_64`.
- **DynamoDB (`PAY_PER_REQUEST`)**: Zero idle cost; billed strictly per read/write request unit and GB stored. PITR is disabled by default; weekly AWS Backup is used instead.
- **Cognito**: Free Tier covers up to 50,000 MAUs (only 1–5 family/admin users expected).
- **CloudWatch Logs**: Log retention capped at **14 days** to prevent unbounded log storage charges.

## 2. Traffic & Growth Scenarios (Methodology)

1. **Low-Traffic (Post-Event Archive)**: ~100–500 monthly visits, <2 GB media -> expected within AWS Free Tier / <$1–$3/month (primarily S3 storage + AWS Backup snapshot storage).
2. **Moderate-Traffic (Active Baptism Invitation Window)**: ~2,000–5,000 visits, ~200 RSVPs, ~100 guest photo uploads -> low single-digit USD/month.
3. **Media-Storage Growth**: As years 2026–2035+ accumulate high-res photos/videos, S3 storage and CloudFront egress become the primary cost drivers; keep video files compressed (MP4 H.264) and rely on `STANDARD_IA` lifecycle transitions for originals.

## 3. AWS Budget Alerts

Terraform provisions `aws_budgets_budget` with a `$20` monthly reference budget and **ACTUAL** cost alert thresholds at:
- **$1** (5%)
- **$5** (25%)
- **$10** (50%)
- **$20** (100%)
