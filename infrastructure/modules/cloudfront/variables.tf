variable "name_prefix" {
  description = "Prefix for resource naming."
  type        = string
}

variable "domain_name" {
  description = "Custom domain name (e.g., ablessedbeginning.com). Leave empty to use default CloudFront domain."
  type        = string
  default     = ""
}

variable "enable_www_redirect" {
  description = "Include www.<domain_name> as an alternate domain name."
  type        = bool
  default     = true
}

variable "price_class" {
  description = "CloudFront price class (PriceClass_100, PriceClass_200, PriceClass_All)."
  type        = string
  default     = "PriceClass_200"
}

variable "static_site_bucket_id" {
  description = "Static site S3 bucket ID."
  type        = string
}

variable "static_site_bucket_arn" {
  description = "Static site S3 bucket ARN."
  type        = string
}

variable "static_site_regional_domain_name" {
  description = "Static site S3 bucket regional domain name."
  type        = string
}

variable "public_media_bucket_id" {
  description = "Public media S3 bucket ID."
  type        = string
}

variable "public_media_bucket_arn" {
  description = "Public media S3 bucket ARN."
  type        = string
}

variable "public_media_regional_domain_name" {
  description = "Public media S3 bucket regional domain name."
  type        = string
}
