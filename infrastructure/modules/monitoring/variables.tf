variable "name_prefix" {
  description = "Prefix for resource naming."
  type        = string
}

variable "alert_email" {
  description = "Optional email address for CloudWatch and AWS Budget alerts."
  type        = string
  default     = ""
}

variable "lambda_function_names" {
  description = "List of Lambda function names to monitor for errors."
  type        = list(string)
}

variable "api_id" {
  description = "API Gateway HTTP API ID."
  type        = string
}

variable "dynamodb_table_name" {
  description = "DynamoDB table name to monitor for throttling."
  type        = string
}
