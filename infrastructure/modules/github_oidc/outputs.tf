output "terraform_role_arn" {
  description = "IAM Role ARN for GitHub Actions Terraform workflow."
  value       = aws_iam_role.terraform.arn
}

output "app_deploy_role_arn" {
  description = "IAM Role ARN for GitHub Actions frontend and backend deployment workflows."
  value       = aws_iam_role.app_deploy.arn
}
