variable "name_prefix" {
  description = "Prefix for resource naming."
  type        = string
}

variable "dynamodb_table_arn" {
  description = "ARN of the DynamoDB table to back up weekly."
  type        = string
}

variable "notification_email" {
  description = "Optional email address to receive backup and restore job notifications."
  type        = string
  default     = ""
}
