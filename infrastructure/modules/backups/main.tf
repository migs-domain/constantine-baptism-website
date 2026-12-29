resource "aws_sns_topic" "backup_notifications" {
  name = "${var.name_prefix}-backup-notifications"
}

resource "aws_sns_topic_policy" "backup_notifications" {
  arn = aws_sns_topic.backup_notifications.arn
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "AllowAWSBackupPublish"
        Effect    = "Allow"
        Principal = { Service = "backup.amazonaws.com" }
        Action    = "SNS:Publish"
        Resource  = aws_sns_topic.backup_notifications.arn
      }
    ]
  })
}

resource "aws_sns_topic_subscription" "email" {
  count     = length(trimspace(var.notification_email)) > 0 ? 1 : 0
  topic_arn = aws_sns_topic.backup_notifications.arn
  protocol  = "email"
  endpoint  = var.notification_email
}

resource "aws_backup_vault" "main" {
  name = "${var.name_prefix}-backup-vault"
}

resource "aws_backup_vault_notifications" "main" {
  backup_vault_name   = aws_backup_vault.main.name
  sns_topic_arn       = aws_sns_topic.backup_notifications.arn
  backup_vault_events = ["BACKUP_JOB_COMPLETED", "BACKUP_JOB_FAILED", "RESTORE_JOB_COMPLETED", "RESTORE_JOB_FAILED"]
}

resource "aws_iam_role" "backup" {
  name = "${var.name_prefix}-aws-backup-role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect    = "Allow"
        Principal = { Service = "backup.amazonaws.com" }
        Action    = "sts:AssumeRole"
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "backup_policy" {
  role       = aws_iam_role.backup.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSBackupServiceRolePolicyForBackup"
}

resource "aws_iam_role_policy_attachment" "restore_policy" {
  role       = aws_iam_role.backup.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSBackupServiceRolePolicyForRestores"
}

resource "aws_backup_plan" "weekly" {
  name = "${var.name_prefix}-weekly-backup-plan"

  rule {
    rule_name         = "weekly-sunday-backup"
    target_vault_name = aws_backup_vault.main.name
    # Every Sunday at 18:00 UTC (02:00 AM SGT Monday low-traffic window)
    schedule          = "cron(0 18 ? * SUN *)"
    start_window      = 60
    completion_window = 180

    lifecycle {
      # Retain latest 8 weekly recovery points (8 * 7 = 56 days)
      delete_after = 56
    }
  }
}

resource "aws_backup_selection" "dynamodb" {
  name         = "${var.name_prefix}-dynamodb-selection"
  iam_role_arn = aws_iam_role.backup.arn
  plan_id      = aws_backup_plan.weekly.id
  resources    = [var.dynamodb_table_arn]
}
