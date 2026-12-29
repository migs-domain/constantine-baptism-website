output "backup_vault_name" {
  description = "Name of the AWS Backup vault."
  value       = aws_backup_vault.main.name
}

output "backup_plan_id" {
  description = "ID of the weekly AWS Backup plan."
  value       = aws_backup_plan.weekly.id
}

output "backup_notifications_topic_arn" {
  description = "ARN of the SNS topic for backup notifications."
  value       = aws_sns_topic.backup_notifications.arn
}
