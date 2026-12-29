# 1. Approved public media (served exclusively via CloudFront OAC)
resource "aws_s3_bucket" "public_media" {
  bucket = "${var.name_prefix}-public-media-${var.account_id}"
}

resource "aws_s3_bucket_versioning" "public_media" {
  bucket = aws_s3_bucket.public_media.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "public_media" {
  bucket = aws_s3_bucket.public_media.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
    bucket_key_enabled = true
  }
}

resource "aws_s3_bucket_public_access_block" "public_media" {
  bucket                  = aws_s3_bucket.public_media.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_lifecycle_configuration" "public_media" {
  bucket = aws_s3_bucket.public_media.id
  rule {
    id     = "public-media-noncurrent-cleanup"
    status = "Enabled"
    filter {}
    noncurrent_version_expiration {
      noncurrent_days = 60
    }
  }
}

# 2. Private original uploads (guest uploads pending moderation + originals)
resource "aws_s3_bucket" "private_uploads" {
  bucket = "${var.name_prefix}-private-uploads-${var.account_id}"
}

resource "aws_s3_bucket_versioning" "private_uploads" {
  bucket = aws_s3_bucket.private_uploads.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "private_uploads" {
  bucket = aws_s3_bucket.private_uploads.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
    bucket_key_enabled = true
  }
}

resource "aws_s3_bucket_public_access_block" "private_uploads" {
  bucket                  = aws_s3_bucket.private_uploads.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_cors_configuration" "private_uploads" {
  bucket = aws_s3_bucket.private_uploads.id
  cors_rule {
    allowed_headers = ["Content-Type", "x-amz-meta-*"]
    allowed_methods = ["PUT", "POST"]
    allowed_origins = var.allowed_cors_origins
    expose_headers  = ["ETag"]
    max_age_seconds = 300
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "private_uploads" {
  bucket = aws_s3_bucket.private_uploads.id
  rule {
    id     = "expire-rejected-or-abandoned-uploads"
    status = "Enabled"
    filter {
      prefix = "pending/"
    }
    expiration {
      days = 30
    }
  }
  rule {
    id     = "transition-originals-to-ia"
    status = "Enabled"
    filter {
      prefix = "originals/"
    }
    transition {
      days          = 90
      storage_class = "STANDARD_IA"
    }
  }
}

resource "aws_s3_bucket_policy" "private_uploads_tls" {
  bucket = aws_s3_bucket.private_uploads.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "DenyInsecureTransport"
        Effect    = "Deny"
        Principal = "*"
        Action    = "s3:*"
        Resource = [
          aws_s3_bucket.private_uploads.arn,
          "${aws_s3_bucket.private_uploads.arn}/*"
        ]
        Condition = {
          Bool = { "aws:SecureTransport" = "false" }
        }
      }
    ]
  })
}

# 3. Private family archive & exports (letters attachments, PDF memory books, Excel exports)
resource "aws_s3_bucket" "family_archive" {
  bucket = "${var.name_prefix}-family-archive-${var.account_id}"
}

resource "aws_s3_bucket_versioning" "family_archive" {
  bucket = aws_s3_bucket.family_archive.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "family_archive" {
  bucket = aws_s3_bucket.family_archive.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
    bucket_key_enabled = true
  }
}

resource "aws_s3_bucket_public_access_block" "family_archive" {
  bucket                  = aws_s3_bucket.family_archive.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_lifecycle_configuration" "family_archive" {
  bucket = aws_s3_bucket.family_archive.id
  rule {
    id     = "expire-temporary-exports"
    status = "Enabled"
    filter {
      prefix = "exports/"
    }
    expiration {
      days = 7
    }
  }
  rule {
    id     = "noncurrent-archive-retention"
    status = "Enabled"
    filter {}
    noncurrent_version_expiration {
      noncurrent_days = 180
    }
  }
}

resource "aws_s3_bucket_policy" "family_archive_tls" {
  bucket = aws_s3_bucket.family_archive.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "DenyInsecureTransport"
        Effect    = "Deny"
        Principal = "*"
        Action    = "s3:*"
        Resource = [
          aws_s3_bucket.family_archive.arn,
          "${aws_s3_bucket.family_archive.arn}/*"
        ]
        Condition = {
          Bool = { "aws:SecureTransport" = "false" }
        }
      }
    ]
  })
}
