output "public_media_bucket_id" {
  description = "ID of the approved public media S3 bucket."
  value       = aws_s3_bucket.public_media.id
}

output "public_media_bucket_arn" {
  description = "ARN of the approved public media S3 bucket."
  value       = aws_s3_bucket.public_media.arn
}

output "public_media_bucket_regional_domain_name" {
  description = "Regional domain name of the approved public media S3 bucket."
  value       = aws_s3_bucket.public_media.bucket_regional_domain_name
}

output "private_uploads_bucket_id" {
  description = "ID of the private guest uploads S3 bucket."
  value       = aws_s3_bucket.private_uploads.id
}

output "private_uploads_bucket_arn" {
  description = "ARN of the private guest uploads S3 bucket."
  value       = aws_s3_bucket.private_uploads.arn
}

output "family_archive_bucket_id" {
  description = "ID of the private family archive and exports S3 bucket."
  value       = aws_s3_bucket.family_archive.id
}

output "family_archive_bucket_arn" {
  description = "ARN of the private family archive and exports S3 bucket."
  value       = aws_s3_bucket.family_archive.arn
}
