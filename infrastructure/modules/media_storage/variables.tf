variable "name_prefix" {
  description = "Prefix for resource naming."
  type        = string
}

variable "account_id" {
  description = "AWS Account ID for globally unique bucket naming."
  type        = string
}

variable "allowed_cors_origins" {
  description = "Allowed origins for presigned browser uploads to private_uploads."
  type        = list(string)
  default     = ["http://localhost:3000"]
}
