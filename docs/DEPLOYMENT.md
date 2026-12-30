# Deployment runbook

Bladefin frontend and API are hosted on the **Bladefin Technologies** Vercel team. GitHub is the source of truth. GoDaddy remains DNS only.

## Projects

| Vercel project | Root directory | Framework |
|---|---|---|
| `bladefin-web` | `frontend` | Next.js |
| `bladefin-api` | `backend` | Express |

Production branch for both projects: `main`.

## Current URLs

| Environment | Website | API |
|---|---|---|
| Production | https://bladefin-web.vercel.app | https://bladefin-api.vercel.app |
| Preview (`dev` / `staging`) | https://bladefin-web-preview.vercel.app | https://bladefin-api-preview.vercel.app |
| Pre-production | https://bladefin-web-env-preproduction-bladefin-technologies.vercel.app | https://bladefin-api-env-preproduction-bladefin-technologies.vercel.app |

Preview and pre-production website URLs require a Vercel login on the Bladefin Technologies team. The matching API URLs are public so the websites can load CMS data.

`bladefintechnologies.com` is still attached to the previous Vercel account. After that domain is moved to `bladefin-web`, production traffic can use the custom domain.

## Branch → environment

| Branch | Vercel environment | Purpose |
|---|---|---|
| pull requests | Preview | Review a change before it lands on `dev` |
| `dev` | Preview (branch-scoped variables) | Daily integration |
| `staging` | Preview (branch-scoped variables) | QA against production-like settings |
| `preprod` | Custom environment `preproduction` | Final release candidate |
| `main` | Production | Live site |

Vercel Pro includes Production, Preview, Development, and **one** custom environment per project. Pre-production uses that custom environment. Development and staging use persistent Preview deployments with branch-specific variables and aliases.

## Release flow

1. Branch from `dev`.
2. Open a PR into `dev`. GitHub Actions **CI** must pass.
3. Merge to `dev`. Vercel deploys the development URLs.
4. Merge `dev` into `staging`, then `preprod`, then `main`.
5. Confirm `/api/health` on the API deployment and the matching website.

Never push application changes straight to `main` unless it is a documented hotfix, and still promote the same commit back through `dev`.

## Required Vercel variables

### API (`bladefin-api`)

- `NODE_ENV=production`
- `APP_ENV` = `development` \| `staging` \| `preproduction` \| `production`
- `MONGO_TARGET=atlas`
- `MONGODB_URI_ATLAS`
- `JWT_SECRET`, `JWT_REFRESH_SECRET`
- `CLIENT_URL`, `CLIENT_URLS`
- `CMS_API_KEY`
- `STORAGE_DRIVER=gridfs`
- SMTP / IMAP mail variables
- `EMAIL_WEBHOOK_SECRET`

Uploads on Vercel are stored in MongoDB GridFS because the serverless filesystem is ephemeral.

### Website (`bladefin-web`)

- `NEXT_PUBLIC_API_URL` pointing at the matching API environment, including `/api`
- `NEXT_PUBLIC_CMS_API_KEY` matching the API `CMS_API_KEY`
- `NEXT_PUBLIC_ANALYTICS_ID` on production
- SMTP variables used by `/api/internal/send-email`

## DNS (GoDaddy)

Leave mail records unchanged:

- MX for Google Workspace
- SPF / DKIM / DMARC TXT records

The domain currently remains on the previous Vercel account. After it is moved to `bladefin-web`, point only the website records at Vercel:

- Apex `bladefintechnologies.com` → Vercel
- `www` → Vercel

Optional later records, after the client confirms:

- `dev.bladefintechnologies.com`
- `staging.bladefintechnologies.com`
- `preprod.bladefintechnologies.com`
- `api.bladefintechnologies.com` and matching API hostnames

## GitHub Actions

Workflow: `.github/workflows/ci.yml`

| Event | What runs |
|---|---|
| Pull request | Website lint + production build, API syntax check |
| Push to `dev`, `staging`, `preprod`, `main` | Same checks |

Vercel Git integration performs the actual deploy after the commit is on GitHub. Connect both `bladefin-web` and `bladefin-api` to `Ali-BladeAhf/BladefinTechnologies` from the Vercel dashboard after installing the Vercel GitHub app on the `Ali-BladeAhf` GitHub account:

1. Open [Vercel GitHub app](https://github.com/apps/vercel) while signed in as `Ali-BladeAhf`.
2. Install it on `Ali-BladeAhf/BladefinTechnologies`.
3. In each Vercel project, Settings → Git → connect that repository.

Until that connection exists, deploys are made with the Vercel CLI.

Do not add a second Vercel CLI deploy job in GitHub Actions after Git integration is connected.

## Atlas

Allow Vercel to reach the cluster (network access `0.0.0.0/0`, or Atlas Vercel integration). Production uses database `bladefin_cms`.
