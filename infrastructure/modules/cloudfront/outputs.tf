output "distribution_id" {
  description = "CloudFront distribution ID."
  value       = aws_cloudfront_distribution.this.id
}

output "distribution_domain_name" {
  description = "CloudFront distribution domain name."
  value       = aws_cloudfront_distribution.this.domain_name
}

output "acm_certificate_validation_records" {
  description = "DNS CNAME records required at the domain registrar to validate the ACM certificate."
  value       = length(aws_acm_certificate.cloudfront) > 0 ? aws_acm_certificate.cloudfront[0].domain_validation_options : []
}
