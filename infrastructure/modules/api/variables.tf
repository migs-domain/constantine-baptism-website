variable "name_prefix" {
  description = "Prefix for resource naming."
  type        = string
}

variable "allowed_cors_origins" {
  description = "Allowed CORS origins for the HTTP API."
  type        = list(string)
}

variable "cognito_app_client_id" {
  description = "Cognito App Client ID used as JWT audience."
  type        = string
}

variable "cognito_issuer_endpoint" {
  description = "Cognito User Pool issuer endpoint URL."
  type        = string
}

variable "log_retention_days" {
  description = "API Gateway access log retention in days."
  type        = number
  default     = 14
}

variable "throttling_burst_limit" {
  description = "API Gateway burst throttling limit."
  type        = number
  default     = 50
}

variable "throttling_rate_limit" {
  description = "API Gateway steady-state rate limit (requests/sec)."
  type        = number
  default     = 25
}

variable "service_integrations" {
  description = "Map of service key to { function_name, invoke_arn }."
  type = map(object({
    function_name = string
    invoke_arn    = string
  }))
}

variable "routes" {
  description = "Map of route_key (e.g. 'POST /rsvp') to { service, auth }."
  type = map(object({
    service = string
    auth    = bool
  }))
}
