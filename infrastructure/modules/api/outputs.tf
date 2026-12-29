output "api_id" {
  description = "API Gateway HTTP API ID."
  value       = aws_apigatewayv2_api.this.id
}

output "api_endpoint" {
  description = "Default execute-api endpoint URL."
  value       = aws_apigatewayv2_api.this.api_endpoint
}

output "api_name" {
  description = "Name of the API Gateway HTTP API."
  value       = aws_apigatewayv2_api.this.name
}
