variable "name_prefix" {
  description = "Prefix for resource naming."
  type        = string
}

variable "deletion_protection_enabled" {
  description = "Enable DynamoDB table deletion protection."
  type        = bool
  default     = false
}

variable "enable_pitr" {
  description = "Enable Point-in-Time Recovery (additional monthly cost; weekly AWS Backup is enabled separately)."
  type        = bool
  default     = false
}
