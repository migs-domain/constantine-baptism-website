# A Blessed Beginning

> *"Our Little One's Journey of Faith, Love & Memories"*

A luxury-cinematic, photo-centered digital baptism invitation that evolves seamlessly into a permanent family memory archive—built on Next.js (static export), AWS Serverless (S3, CloudFront OAC, API Gateway HTTP API, Lambda, DynamoDB, Cognito), and Terraform IaC.

## Features

- **Interactive Baptism Invitation**: Animated opening screen, envelope reveal, baby portrait, Save the Date, live countdown (auto-transitions to celebration message post-event), parents' message, Matthew 19:14, ceremony & reception details, event timeline, Ninongs & Ninangs list, Google Maps links, and venue QR codes.
- **RSVP System & Organizer Dashboard**: Duplicate-protected RSVP submission, self-service RSVP lookup/update, companion tracking, and a Cognito-authenticated admin dashboard with search, headcount calculation, and `.xlsx` Excel export.
- **Moderated Guestbook**: Prayers, blessings, godparents' special messages, and thank-you section; all guest submissions remain private until approved.
- **Photo & Video Gallery**: Categorized gallery (Newborn, Milestones, Baptism Ceremony, Family, Highlights Video, Guest Contributions) with presigned S3 guest uploads and admin moderation.
- **Permanent Memory Book & Growing-Up Archive**: Annual chapters (2026+), milestones, printable PDF Memory Book generator, and a private **"Letters to Our Child"** sanctuary (Age 1, 5, 10, 18) restricted to authorized family members.

## Prerequisites

- Node.js `>= 22` and npm
- Terraform `>= 1.10` (validated on `1.16.3`)
- AWS CLI v2 (for bootstrap & manual operations)

## Local Development

### Frontend

```bash
cd frontend
npm install
npm run typecheck
npm test
npm run dev
```

To build the static export (`frontend/out/`):

```bash
npm run build
```

### Backend

```bash
cd backend
npm install
npm run typecheck
npm test
npm run build
```

## Repository Structure

```text
├── frontend/                   # Next.js 15 static export, Tailwind CSS, Framer Motion
├── backend/                    # AWS Lambda TypeScript services (rsvp, guestbook, media, memories, admin)
├── infrastructure/
│   ├── bootstrap/              # S3 remote state bucket (use_lockfile = true)
│   ├── modules/                # static_site, cloudfront, media_storage, dynamodb, cognito, lambda, api, backups, monitoring, github_oidc
│   └── environments/prod/      # Production root Terraform configuration
├── scripts/                    # DynamoDB restore & offline archive export scripts
├── docs/                       # Architecture, deployment, security, cost, backup & DR runbooks
└── .github/workflows/          # CI/CD: terraform.yml, frontend.yml, backend.yml (OIDC)
```

## Documentation

- [Architecture](docs/architecture.md)
- [Deployment & DNS Guide](docs/deployment.md)
- [Backup & Restore](docs/backup-restore.md)
- [Security & Privacy](docs/security.md)
- [Cost Estimation](docs/cost-estimation.md)
- [Disaster Recovery](docs/disaster-recovery.md)
- [Operations Runbook](docs/operations-runbook.md)
