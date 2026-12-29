resource "aws_iam_openid_connect_provider" "github" {
  count           = var.create_oidc_provider ? 1 : 0
  url             = "https://token.actions.githubusercontent.com"
  client_id_list  = ["sts.amazonaws.com"]
  thumbprint_list = ["6938fd4d98bab03faadb97b34396831e3780aea1", "1c58a3a8518e8759bf075b76b750d4f2df264fcd"]
}

locals {
  oidc_provider_arn = var.create_oidc_provider ? aws_iam_openid_connect_provider.github[0].arn : var.existing_oidc_provider_arn
  repo_parts        = split("/", var.github_repository)
  repo_with_ids     = length(local.repo_parts) == 2 ? "${local.repo_parts[0]}@*/${local.repo_parts[1]}@*" : var.github_repository
}

# 1. Infrastructure Deployment Role (for terraform.yml)
resource "aws_iam_role" "terraform" {
  name = "${var.name_prefix}-github-terraform-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Federated = local.oidc_provider_arn
        }
        Action = "sts:AssumeRoleWithWebIdentity"
        Condition = {
          StringEquals = {
            "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
          }
          StringLike = {
            "token.actions.githubusercontent.com:sub" = [
              "repo:${var.github_repository}:*",
              "repo:${local.repo_with_ids}:*"
            ]
          }
        }
      }
    ]
  })
}

resource "aws_iam_role_policy" "terraform_infra" {
  name = "${var.name_prefix}-github-terraform-policy"
  role = aws_iam_role.terraform.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "TerraformStateBucketAccess"
        Effect = "Allow"
        Action = [
          "s3:GetObject",
          "s3:PutObject",
          "s3:DeleteObject",
          "s3:ListBucket"
        ]
        Resource = [
          "arn:aws:s3:::${var.tfstate_bucket_name}",
          "arn:aws:s3:::${var.tfstate_bucket_name}/*"
        ]
      },
      {
        Sid    = "InfrastructureManagement"
        Effect = "Allow"
        Action = [
          "s3:*",
          "cloudfront:*",
          "acm:*",
          "apigateway:*",
          "lambda:*",
          "dynamodb:*",
          "cognito-idp:*",
          "logs:*",
          "cloudwatch:*",
          "sns:*",
          "backup:*",
          "budgets:*",
          "iam:Get*",
          "iam:List*",
          "iam:CreateRole",
          "iam:DeleteRole",
          "iam:PutRolePolicy",
          "iam:DeleteRolePolicy",
          "iam:AttachRolePolicy",
          "iam:DetachRolePolicy",
          "iam:PassRole",
          "iam:TagRole",
          "iam:UpdateAssumeRolePolicy"
        ]
        Resource = "*"
      }
    ]
  })
}

# 2. Application Deployment Role (for frontend.yml and backend.yml - least privilege)
resource "aws_iam_role" "app_deploy" {
  name = "${var.name_prefix}-github-app-deploy-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Federated = local.oidc_provider_arn
        }
        Action = "sts:AssumeRoleWithWebIdentity"
        Condition = {
          StringEquals = {
            "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
          }
          StringLike = {
            "token.actions.githubusercontent.com:sub" = [
              "repo:${var.github_repository}:ref:refs/heads/master",
              "repo:${var.github_repository}:environment:production",
              "repo:${local.repo_with_ids}:ref:refs/heads/master",
              "repo:${local.repo_with_ids}:environment:production"
            ]
          }
        }
      }
    ]
  })
}

resource "aws_iam_role_policy" "app_deploy" {
  name = "${var.name_prefix}-github-app-deploy-policy"
  role = aws_iam_role.app_deploy.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "StaticSiteSync"
        Effect = "Allow"
        Action = [
          "s3:PutObject",
          "s3:DeleteObject",
          "s3:ListBucket",
          "s3:GetObject"
        ]
        Resource = [
          var.static_site_bucket_arn,
          "${var.static_site_bucket_arn}/*"
        ]
      },
      {
        Sid    = "CloudFrontInvalidation"
        Effect = "Allow"
        Action = [
          "cloudfront:CreateInvalidation",
          "cloudfront:GetInvalidation"
        ]
        Resource = "arn:aws:cloudfront::${var.account_id}:distribution/${var.cloudfront_distribution_id}"
      },
      {
        Sid    = "LambdaCodeDeploy"
        Effect = "Allow"
        Action = [
          "lambda:UpdateFunctionCode",
          "lambda:GetFunction",
          "lambda:GetFunctionConfiguration"
        ]
        Resource = var.lambda_function_arns
      }
    ]
  })
}
