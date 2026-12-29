variable "aws_region" {
  description = "Primary AWS region."
  type        = string
  default     = "ap-southeast-1"
}

variable "project_name" {
  description = "Project slug."
  type        = string
  default     = "a-blessed-beginning"
}

variable "environment" {
  description = "Deployment environment name."
  type        = string
  default     = "prod"
}

variable "domain_name" {
  description = "Custom domain name (e.g., ablessedbeginning.com). Leave empty until domain is ready."
  type        = string
  default     = ""
}

variable "enable_www_redirect" {
  description = "Include www.<domain_name> as a CloudFront alias."
  type        = bool
  default     = true
}

variable "cloudfront_price_class" {
  description = "CloudFront price class."
  type        = string
  default     = "PriceClass_200"
}

variable "github_repository" {
  description = "GitHub repository in owner/repo format for OIDC trust policy."
  type        = string
  default     = "owner/constantine-baptism-website"
}

variable "tfstate_bucket_name" {
  description = "Name of the S3 bucket created by infrastructure/bootstrap."
  type        = string
  default     = "a-blessed-beginning-tfstate-placeholder"
}

variable "create_github_oidc_provider" {
  description = "Create GitHub OIDC provider in IAM (false if already created in this AWS account)."
  type        = bool
  default     = true
}

variable "existing_github_oidc_provider_arn" {
  description = "Existing GitHub OIDC provider ARN if create_github_oidc_provider is false."
  type        = string
  default     = ""
}

variable "alert_email" {
  description = "Optional email address for backup notifications, CloudWatch alarms, and AWS Budget alerts."
  type        = string
  default     = ""
}

variable "turnstile_secret_key" {
  description = "Cloudflare Turnstile secret key for public form bot protection (leave empty in dev/test)."
  type        = string
  sensitive   = true
  default     = ""
}
