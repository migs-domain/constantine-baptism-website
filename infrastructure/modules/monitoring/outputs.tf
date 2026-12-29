output "alerts_topic_arn" {
  description = "ARN of the SNS topic for operational and budget alerts."
  value       = aws_sns_topic.alerts.arn
}
