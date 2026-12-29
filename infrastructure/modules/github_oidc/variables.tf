variable "name_prefix" {
  description = "Prefix for resource naming."
  type        = string
}

variable "account_id" {
  description = "AWS Account ID."
  type        = string
}

variable "create_oidc_provider" {
  description = "Whether to create the GitHub OIDC provider in IAM (set false if one already exists in the account)."
  type        = bool
  default     = true
}

variable "existing_oidc_provider_arn" {
  description = "ARN of an existing GitHub OIDC provider if create_oidc_provider is false."
  type        = string
  default     = ""
}

variable "github_repository" {
  description = "GitHub repository in owner/repo format (e.g., migs/constantine-baptism-website)."
  type        = string
}

variable "tfstate_bucket_name" {
  description = "Name of the Terraform remote state S3 bucket."
  type        = string
}

variable "static_site_bucket_arn" {
  description = "ARN of the static site S3 bucket."
  type        = string
}

variable "cloudfront_distribution_id" {
  description = "CloudFront distribution ID for cache invalidation."
  type        = string
}

variable "lambda_function_arns" {
  description = "List of Lambda function ARNs that app_deploy role is allowed to update."
  type        = list(string)
}
