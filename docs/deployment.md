# Deployment Guide

## 1. Prerequisites

- AWS Account with permissions to bootstrap Terraform state and deploy serverless resources.
- GitHub repository with `production` environment configured (recommended: require manual reviewer approval).
- Domain owned at your existing registrar.

## 2. Step 1 — Bootstrap Terraform Remote State

Run once locally with AWS credentials:

```bash
cd infrastructure/bootstrap
terraform init
terraform apply
```

Note the output `state_bucket_name`.

## 3. Step 2 — Configure Production Variables & Deploy Infrastructure

1. Copy `infrastructure/environments/prod/terraform.tfvars.example` to `terraform.tfvars` (never commit `terraform.tfvars`).
2. Set `tfstate_bucket_name`, `github_repository`, `domain_name`, and `alert_email`.
3. Initialize and review the plan:

```bash
cd infrastructure/environments/prod
terraform init -backend-config="bucket=<state_bucket_name>"
terraform plan -out=tfplan
```

4. **If `domain_name` is set (External Registrar DNS)**: Create and DNS-validate the `us-east-1` ACM certificate **before** creating CloudFront (otherwise CloudFront will fail with `InvalidViewerCertificate`):

```bash
# 4a. Create only the ACM certificate first
terraform apply -target=module.cloudfront.aws_acm_certificate.cloudfront

# 4b. Print the CNAME validation record(s)
terraform output acm_validation_records
```

Add the **ACM SSL Validation CNAME(s)** at your domain registrar (e.g., Hostinger) and wait until the certificate status in **AWS Console → Certificate Manager (`us-east-1`)** shows **Issued** (typically 5–15 minutes).

5. Apply the full infrastructure plan once ACM is **Issued** (or directly if `domain_name = ""`):

```bash
terraform apply
```

## 4. Step 3 — Registrar DNS Configuration

Do **not** migrate DNS to Route 53. After `terraform apply` completes, add the following traffic records at your domain registrar:

1. **Root / Apex Domain (`yourdomain.com`)**: Add an `ALIAS` / `ANAME` (or CNAME flattening if supported by your registrar) pointing to `cloudfront_domain_name`.
2. **`www.yourdomain.com`**: Add a `CNAME` pointing to `cloudfront_domain_name`.
3. **`api.yourdomain.com` (optional)**: If using a custom API domain, point a `CNAME` to the API Gateway domain target.

Verify HTTPS once DNS propagates:

```bash
curl -I https://yourdomain.com
```

## 5. Step 4 — Create Initial Cognito Administrator

```bash
aws cognito-idp admin-create-user \
  --user-pool-id <cognito_user_pool_id> \
  --username <admin-email> \
  --user-attributes Name=email,Value=<admin-email> Name=email_verified,Value=true

aws cognito-idp admin-add-user-to-group \
  --user-pool-id <cognito_user_pool_id> \
  --username <admin-email> \
  --group-name admins
```

## 6. Step 5 — GitHub Actions Secrets & Variables

- **Secrets**:
  - `AWS_TERRAFORM_ROLE_ARN` (from `terraform output github_terraform_role_arn`)
  - `AWS_APP_DEPLOY_ROLE_ARN` (from `terraform output github_app_deploy_role_arn`)
- **Variables**:
  - `TFSTATE_BUCKET`, `DOMAIN_NAME`, `ALERT_EMAIL`, `STATIC_SITE_BUCKET`, `CLOUDFRONT_DISTRIBUTION_ID`, `SITE_DOMAIN`, `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_COGNITO_USER_POOL_ID`, `NEXT_PUBLIC_COGNITO_CLIENT_ID`, `NEXT_PUBLIC_EVENT_DATE_ISO`.
