output "user_pool_id" {
  description = "Cognito User Pool ID."
  value       = aws_cognito_user_pool.admin.id
}

output "user_pool_arn" {
  description = "Cognito User Pool ARN."
  value       = aws_cognito_user_pool.admin.arn
}

output "user_pool_endpoint" {
  description = "Cognito User Pool issuer endpoint."
  value       = "https://${aws_cognito_user_pool.admin.endpoint}"
}

output "app_client_id" {
  description = "Cognito App Client ID."
  value       = aws_cognito_user_pool_client.web.id
}
