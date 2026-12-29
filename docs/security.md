# Security & Privacy Design

## 1. Privacy by Design

- **Public Data**: Invitation details, approved guestbook entries, approved gallery media, and non-private memories.
- **Private Data**: Complete RSVP guest list, companion names, unapproved uploads, original uploads, private family letters (`Age 1, 5, 10, 18`), and audit logs.
- **No PII in Static Assets or Logs**: Private data is never embedded in Next.js static bundles, and Lambda handlers do not log PII payloads.

## 2. Authentication & Authorization

- **Admin & Family Authentication**: Amazon Cognito User Pool with strong password policy (12+ chars, mixed case, numbers, symbols) and admin-only user creation.
- **Server-Side Authorization**:
  - API Gateway HTTP API enforces Cognito JWT verification on `/admin/*` and `/family/letters`.
  - Lambda handlers additionally inspect `cognito:groups` (`admins` vs `family`) so non-admin family viewers cannot access admin moderation or RSVP exports.

## 3. IAM & Storage Security

- Every Lambda function has a dedicated, least-privilege IAM role scoped to only the required DynamoDB actions and S3 bucket prefixes.
- All S3 buckets enforce **Block Public Access**, **SSE-S3 encryption at rest**, **versioning**, and **TLS-only bucket policies**.
- CloudFront accesses `static_site` and `public_media` exclusively via **Origin Access Control (OAC)** and injects security headers (`HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`).

## 4. Input Validation, Bot Protection & Upload Security

- All public and admin inputs are validated and sanitized using `zod` schemas (`backend/src/shared/validation.ts`).
- Optional **Cloudflare Turnstile** verification protects public RSVP, guestbook, and media presign endpoints.
- Guest media uploads use **300-second presigned PUT URLs** into `private_uploads/pending/` with strict MIME type (`image/jpeg`, `image/png`, `image/webp`, `video/mp4`, `video/quicktime`) and size limits (10 MB images, 100 MB videos).
- API Gateway HTTP API applies steady-state throttling (`25 req/s`, burst `50`).

## 5. Audit Trail

- All administrative and moderation actions (RSVP updates, Excel/PDF exports, guestbook/media approvals & deletions, private family letter creation) are recorded in DynamoDB (`PK = AUDIT#<yyyy-mm>`).
