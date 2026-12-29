data "aws_caller_identity" "current" {}

locals {
  name_prefix = "${var.project_name}-${var.environment}"
  account_id  = data.aws_caller_identity.current.account_id

  cors_origins = length(trimspace(var.domain_name)) > 0 ? [
    "https://${var.domain_name}",
    "https://www.${var.domain_name}",
    "http://localhost:3000"
  ] : ["http://localhost:3000", "https://${module.cloudfront.distribution_domain_name}"]

  dynamodb_rw_resources = [
    module.dynamodb.table_arn,
    "${module.dynamodb.table_arn}/index/*"
  ]
}

module "static_site" {
  source      = "../../modules/static_site"
  name_prefix = local.name_prefix
  account_id  = local.account_id
}

module "media_storage" {
  source               = "../../modules/media_storage"
  name_prefix          = local.name_prefix
  account_id           = local.account_id
  allowed_cors_origins = local.cors_origins
}

module "cloudfront" {
  source = "../../modules/cloudfront"
  providers = {
    aws.us_east_1 = aws.us_east_1
  }

  name_prefix                       = local.name_prefix
  domain_name                       = var.domain_name
  enable_www_redirect               = var.enable_www_redirect
  price_class                       = var.cloudfront_price_class
  static_site_bucket_id             = module.static_site.bucket_id
  static_site_bucket_arn            = module.static_site.bucket_arn
  static_site_regional_domain_name  = module.static_site.bucket_regional_domain_name
  public_media_bucket_id            = module.media_storage.public_media_bucket_id
  public_media_bucket_arn           = module.media_storage.public_media_bucket_arn
  public_media_regional_domain_name = module.media_storage.public_media_bucket_regional_domain_name
}

module "dynamodb" {
  source                      = "../../modules/dynamodb"
  name_prefix                 = local.name_prefix
  deletion_protection_enabled = false
  enable_pitr                 = false
}

module "cognito" {
  source      = "../../modules/cognito"
  name_prefix = local.name_prefix
}

# Lambda Services (5 logical services with least-privilege IAM)
module "lambda_rsvp" {
  source        = "../../modules/lambda"
  name_prefix   = local.name_prefix
  function_name = "rsvp"
  memory_size   = 256
  timeout       = 10
  environment_variables = {
    TABLE_NAME           = module.dynamodb.table_name
    TURNSTILE_SECRET_KEY = var.turnstile_secret_key
  }
  iam_policy_statements = [
    {
      Effect   = "Allow"
      Action   = ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:Query"]
      Resource = local.dynamodb_rw_resources
    }
  ]
}

module "lambda_guestbook" {
  source        = "../../modules/lambda"
  name_prefix   = local.name_prefix
  function_name = "guestbook"
  memory_size   = 256
  timeout       = 10
  environment_variables = {
    TABLE_NAME           = module.dynamodb.table_name
    TURNSTILE_SECRET_KEY = var.turnstile_secret_key
  }
  iam_policy_statements = [
    {
      Effect   = "Allow"
      Action   = ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:Query"]
      Resource = local.dynamodb_rw_resources
    }
  ]
}

module "lambda_media" {
  source        = "../../modules/lambda"
  name_prefix   = local.name_prefix
  function_name = "media"
  memory_size   = 512
  timeout       = 15
  environment_variables = {
    TABLE_NAME             = module.dynamodb.table_name
    PRIVATE_UPLOADS_BUCKET = module.media_storage.private_uploads_bucket_id
    PUBLIC_MEDIA_BUCKET    = module.media_storage.public_media_bucket_id
    CLOUDFRONT_DOMAIN      = length(trimspace(var.domain_name)) > 0 ? var.domain_name : module.cloudfront.distribution_domain_name
    TURNSTILE_SECRET_KEY   = var.turnstile_secret_key
  }
  iam_policy_statements = [
    {
      Effect   = "Allow"
      Action   = ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:DeleteItem", "dynamodb:Query"]
      Resource = local.dynamodb_rw_resources
    },
    {
      Effect   = "Allow"
      Action   = ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"]
      Resource = "${module.media_storage.private_uploads_bucket_arn}/*"
    },
    {
      Effect   = "Allow"
      Action   = ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"]
      Resource = "${module.media_storage.public_media_bucket_arn}/*"
    }
  ]
}

module "lambda_admin" {
  source        = "../../modules/lambda"
  name_prefix   = local.name_prefix
  function_name = "admin"
  memory_size   = 512
  timeout       = 25
  environment_variables = {
    TABLE_NAME             = module.dynamodb.table_name
    PRIVATE_UPLOADS_BUCKET = module.media_storage.private_uploads_bucket_id
    PUBLIC_MEDIA_BUCKET    = module.media_storage.public_media_bucket_id
    FAMILY_ARCHIVE_BUCKET  = module.media_storage.family_archive_bucket_id
    CLOUDFRONT_DOMAIN      = length(trimspace(var.domain_name)) > 0 ? var.domain_name : module.cloudfront.distribution_domain_name
  }
  iam_policy_statements = [
    {
      Effect   = "Allow"
      Action   = ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:DeleteItem", "dynamodb:Query", "dynamodb:Scan"]
      Resource = local.dynamodb_rw_resources
    },
    {
      Effect = "Allow"
      Action = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
      Resource = [
        "${module.media_storage.private_uploads_bucket_arn}/*",
        "${module.media_storage.public_media_bucket_arn}/*",
        "${module.media_storage.family_archive_bucket_arn}/*"
      ]
    }
  ]
}

module "api" {
  source                  = "../../modules/api"
  name_prefix             = local.name_prefix
  allowed_cors_origins    = local.cors_origins
  cognito_app_client_id   = module.cognito.app_client_id
  cognito_issuer_endpoint = module.cognito.user_pool_endpoint

  service_integrations = {
    rsvp = {
      function_name = module.lambda_rsvp.function_name
      invoke_arn    = module.lambda_rsvp.invoke_arn
    }
    guestbook = {
      function_name = module.lambda_guestbook.function_name
      invoke_arn    = module.lambda_guestbook.invoke_arn
    }
    media = {
      function_name = module.lambda_media.function_name
      invoke_arn    = module.lambda_media.invoke_arn
    }
    admin = {
      function_name = module.lambda_admin.function_name
      invoke_arn    = module.lambda_admin.invoke_arn
    }
  }

  routes = {
    # Public RSVP endpoints
    "POST /rsvp"       = { service = "rsvp", auth = false }
    "PUT /rsvp/{id}"   = { service = "rsvp", auth = false }
    "GET /rsvp/lookup" = { service = "rsvp", auth = false }
    # Admin RSVP endpoints
    "GET /admin/rsvps"        = { service = "admin", auth = true }
    "PUT /admin/rsvps/{id}"   = { service = "admin", auth = true }
    "GET /admin/rsvps/export" = { service = "admin", auth = true }
    # Guestbook endpoints
    "GET /guestbook"               = { service = "guestbook", auth = false }
    "POST /guestbook"              = { service = "guestbook", auth = false }
    "GET /admin/guestbook"         = { service = "admin", auth = true }
    "PATCH /admin/guestbook/{id}"  = { service = "admin", auth = true }
    "DELETE /admin/guestbook/{id}" = { service = "admin", auth = true }
    # Media endpoints
    "GET /media"               = { service = "media", auth = false }
    "POST /media/presign"      = { service = "media", auth = false }
    "POST /media/complete"     = { service = "media", auth = false }
    "GET /admin/media"         = { service = "admin", auth = true }
    "PATCH /admin/media/{id}"  = { service = "admin", auth = true }
    "DELETE /admin/media/{id}" = { service = "admin", auth = true }
    # Audit Log
    "GET /admin/audit" = { service = "admin", auth = true }
  }
}

module "backups" {
  source             = "../../modules/backups"
  name_prefix        = local.name_prefix
  dynamodb_table_arn = module.dynamodb.table_arn
  notification_email = var.alert_email
}

module "monitoring" {
  source      = "../../modules/monitoring"
  name_prefix = local.name_prefix
  alert_email = var.alert_email
  lambda_function_names = [
    module.lambda_rsvp.function_name,
    module.lambda_guestbook.function_name,
    module.lambda_media.function_name,
    module.lambda_admin.function_name
  ]
  api_id              = module.api.api_id
  dynamodb_table_name = module.dynamodb.table_name
}

module "github_oidc" {
  source                     = "../../modules/github_oidc"
  name_prefix                = local.name_prefix
  account_id                 = local.account_id
  create_oidc_provider       = var.create_github_oidc_provider
  existing_oidc_provider_arn = var.existing_github_oidc_provider_arn
  github_repository          = var.github_repository
  tfstate_bucket_name        = var.tfstate_bucket_name
  static_site_bucket_arn     = module.static_site.bucket_arn
  cloudfront_distribution_id = module.cloudfront.distribution_id
  lambda_function_arns = [
    module.lambda_rsvp.function_arn,
    module.lambda_guestbook.function_arn,
    module.lambda_media.function_arn,
    module.lambda_admin.function_arn
  ]
}
