# System Architecture — A Blessed Beginning

## 1. High-Level AWS Serverless Architecture

- **Primary Region**: `ap-southeast-1` (Singapore)
- **CloudFront ACM Certificate Region**: `us-east-1`
- **DNS**: Managed at the owner's existing domain registrar (no Route 53 migration).

```text
User Browser
   │
   ├─► Amazon CloudFront (HTTPS, Security Headers, PriceClass_200)
   │      ├── Default (*) ──OAC──► S3: static_site (Next.js static export)
   │      └── /media/*    ──OAC──► S3: public_media (Approved photos/videos)
   │
   └─► Amazon API Gateway HTTP API (CORS, Throttling: 25 rps / 50 burst)
          ├── Public Routes (POST /rsvp, GET/POST /guestbook, GET /media, POST /media/presign, GET /memories)
          └── Protected Routes (Cognito JWT Authorizer: /admin/*, /family/letters)
                 │
                 ▼
          AWS Lambda (Node.js 22, arm64)
          ├── rsvp       ├── guestbook   ├── media
          ├── memories   └── admin (Excel .xlsx & PDF Memory Book)
                 │
                 ├──► Amazon DynamoDB (On-Demand, Single-Table, GSI1, GSI2)
                 └──► Amazon S3 (private_uploads, public_media, family_archive)
```

## 2. DynamoDB Single-Table Design (`a-blessed-beginning-prod-data`)

| Entity | PK | SK | GSI1PK / GSI1SK | GSI2PK / GSI2SK |
| :--- | :--- | :--- | :--- | :--- |
| **RSVP** | `RSVP#<id>` | `METADATA` | `RSVP_STATUS#<status>` / `<createdAt>` | `RSVP_NAME#<normName>` / `<id>` |
| **Guestbook** | `GUESTBOOK#<id>` | `METADATA` | `GUESTBOOK_STATUS#<status>` / `<createdAt>` | — |
| **Media** | `MEDIA#<id>` | `METADATA` | `MEDIA_STATUS#<status>#<cat>` / `<createdAt>` | `MEDIA_ALL#<status>` / `<createdAt>` |
| **Memory / Letter** | `MEMORY#<year>` | `<createdAt>#<id>` | `MEMORY_TYPE#<type>` / `<year>#<createdAt>` | — |
| **Audit Log** | `AUDIT#<yyyy-mm>` | `<timestamp>#<id>` | `AUDIT_ACTOR#<sub>` / `<timestamp>` | — |

## 3. Security & Storage Boundaries

1. **Static Site Bucket**: Private, Block Public Access ON, readable only by CloudFront OAC.
2. **Public Media Bucket**: Private, Block Public Access ON, readable only by CloudFront OAC (`/media/*`).
3. **Private Uploads Bucket**: Completely private; guests upload via 300s presigned PUT URLs into `pending/`. Unapproved uploads expire after 30 days.
4. **Family Archive Bucket**: Completely private; stores `.xlsx` and `.pdf` exports (`exports/` expires in 7 days) and private family letter assets.
