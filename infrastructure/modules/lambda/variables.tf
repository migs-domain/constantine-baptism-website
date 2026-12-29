variable "name_prefix" {
  description = "Prefix for resource naming."
  type        = string
}

variable "function_name" {
  description = "Logical name of the Lambda service (e.g. rsvp, guestbook, media, memories, admin)."
  type        = string
}

variable "memory_size" {
  description = "Lambda memory allocation in MB."
  type        = number
  default     = 256
}

variable "timeout" {
  description = "Lambda timeout in seconds."
  type        = number
  default     = 10
}

variable "log_retention_days" {
  description = "CloudWatch log retention in days."
  type        = number
  default     = 14
}

variable "environment_variables" {
  description = "Environment variables passed to the Lambda function."
  type        = map(string)
  default     = {}
}

variable "iam_policy_statements" {
  description = "Least-privilege IAM policy statements attached to this Lambda role."
  type        = any
  default     = []
}
