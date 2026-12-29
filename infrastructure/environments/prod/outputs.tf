output "cloudfront_domain_name" {
  description = "CloudFront distribution domain name."
  value       = module.cloudfront.distribution_domain_name
}

output "cloudfront_distribution_id" {
  description = "CloudFront distribution ID."
  value       = module.cloudfront.distribution_id
}

output "acm_validation_records" {
  description = "DNS records to add at your registrar for ACM SSL certificate validation."
  value       = module.cloudfront.acm_certificate_validation_records
}

output "api_endpoint" {
  description = "API Gateway HTTP API endpoint URL."
  value       = module.api.api_endpoint
}

output "static_site_bucket" {
  description = "S3 bucket for static frontend assets."
  value       = module.static_site.bucket_id
}

output "cognito_user_pool_id" {
  description = "Cognito User Pool ID."
  value       = module.cognito.user_pool_id
}

output "cognito_app_client_id" {
  description = "Cognito App Client ID."
  value       = module.cognito.app_client_id
}

output "dynamodb_table_name" {
  description = "DynamoDB table name."
  value       = module.dynamodb.table_name
}

output "github_terraform_role_arn" {
  description = "IAM role ARN for GitHub Actions Terraform workflow."
  value       = module.github_oidc.terraform_role_arn
}

output "github_app_deploy_role_arn" {
  description = "IAM role ARN for GitHub Actions frontend/backend deployment workflows."
  value       = module.github_oidc.app_deploy_role_arn
}
