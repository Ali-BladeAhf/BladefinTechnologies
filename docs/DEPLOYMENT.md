# Deployment runbook

Bladefin frontend and API are hosted on the **Bladefin Technologies** Vercel team. GitHub is the source of truth. GoDaddy remains DNS only. MongoDB Atlas is the database for local development and every Vercel environment.

## Projects

| Vercel project | Root directory | Framework |
|---|---|---|
| `bladefin-web` | `frontend` | Next.js |
| `bladefin-api` | `backend` | Express |

Production branch for both projects: `main`.

Node.js: `engines.node` is `>=26`, so Vercel uses the latest supported 26.x runtime. GitHub Actions uses `lts/*` and the Node 24 action majors (`checkout@v7`, `setup-node@v7`).

## Client URLs

These are the intended public hostnames after the GoDaddy domain is attached to the client Vercel team.

| Environment | Website | API |
|---|---|---|
| Local | http://localhost:3000 | http://localhost:5000/api |
| Development | https://dev.bladefintechnologies.com | https://api-dev.bladefintechnologies.com/api |
| Staging | https://staging.bladefintechnologies.com | https://api-staging.bladefintechnologies.com/api |
| Pre-production | https://preprod.bladefintechnologies.com | https://api-preprod.bladefintechnologies.com/api |
| Production | https://bladefintechnologies.com | https://api.bladefintechnologies.com/api |

Until those hostnames are added in Vercel and GoDaddy, use the current Vercel URLs:

| Environment | Website | API |
|---|---|---|
| Development | https://bladefin-web-dev.vercel.app | https://bladefin-api-dev.vercel.app/api |
| Staging | https://bladefin-web-staging.vercel.app | https://bladefin-api-staging.vercel.app/api |
| Pre-production | https://bladefin-web-env-preproduction-bladefin-technologies.vercel.app | https://bladefin-api-env-preproduction-bladefin-technologies.vercel.app/api |
| Production | https://bladefin-web.vercel.app | https://bladefin-api.vercel.app/api |

Preview and pre-production website URLs require a Vercel login on the Bladefin Technologies team.

`bladefintechnologies.com` is still attached to the previous Vercel account. After it is moved, production can use the custom domain.

## How CI/CD works

1. A developer opens a pull request into `dev`.
2. GitHub Actions runs website lint + production build, and an API syntax/boot check.
3. After CI is green, the pull request is merged.
4. A push to `dev`, `staging`, `preprod`, or `main` runs the same checks, then deploys that branch to Vercel.
5. The same commit is promoted `dev` → `staging` → `preprod` → `main`.

You can also open **Actions → CI/CD → Run workflow** and choose `dev`, `staging`, `preprod`, or `prod`.

GitHub Actions owns deploys. Vercel builds and hosts the deployment for that stage. Pull requests run checks only.

Required GitHub secret: `VERCEL_TOKEN`, created at [https://vercel.com/account/tokens](https://vercel.com/account/tokens) by a member of the `bladefin-technologies` team.

## Branch → environment

| Branch | Vercel environment | Purpose |
|---|---|---|
| pull requests | Checks only | Review a change before it lands on `dev` |
| `dev` | Preview, aliased to `*-dev.vercel.app` | Daily integration |
| `staging` | Preview, aliased to `*-staging.vercel.app` | QA against production-like settings |
| `preprod` | Custom environment `preproduction` | Final release candidate |
| `main` | Production | Live site |

Vercel Pro includes Production, Preview, Development, and **one** custom environment per project. Pre-production uses that custom environment. Development and staging both deploy as Preview, then Actions assigns a stable alias for each stage.

## Run each environment

### Local

```bash
# Terminal 1 — API, Atlas + Cloudinary
cd backend
cp .env.example .env   # first time only
# set MONGO_TARGET=atlas, MONGODB_URI_ATLAS, and Cloudinary keys
npm install
npm run dev            # http://localhost:5000

# Terminal 2 — website
cd frontend
cp .env.example .env   # first time only
# NEXT_PUBLIC_API_URL=http://localhost:5000/api
npm install
npm run dev            # http://localhost:3000
```

Open http://localhost:3000 and http://localhost:5000/api/health.

### Development

1. Create a branch from `dev`.
2. Open a pull request into `dev`.
3. Wait for CI to pass, then merge.
4. Wait for the **Deploy development** job to finish.
5. Check https://bladefin-api-dev.vercel.app/api/health
6. Check https://bladefin-web-dev.vercel.app

### Staging

1. Merge `dev` into `staging`.
2. Wait for CI and the **Deploy staging** job.
3. Check https://bladefin-api-staging.vercel.app/api/health
4. Check https://bladefin-web-staging.vercel.app

### Pre-production

1. Merge `staging` into `preprod`.
2. Wait for CI and the **Deploy preproduction** job.
3. Check https://bladefin-api-env-preproduction-bladefin-technologies.vercel.app/api/health
4. Check https://bladefin-web-env-preproduction-bladefin-technologies.vercel.app

### Production

1. Merge `preprod` into `main`.
2. Wait for CI and the **Deploy production** job.
3. Check https://bladefin-api.vercel.app/api/health
4. Check https://bladefin-web.vercel.app
5. After the custom domain is attached, use https://bladefintechnologies.com and https://api.bladefintechnologies.com/api

Never push application changes straight to `main` unless it is a documented hotfix, and still promote the same commit back through `dev`.

## Required Vercel variables

### API (`bladefin-api`)

- `NODE_ENV=production`
- `APP_ENV` = `development` | `staging` | `preproduction` | `production`
- `MONGO_TARGET=atlas`
- `MONGODB_URI_ATLAS`
- `JWT_SECRET`, `JWT_REFRESH_SECRET`
- `CLIENT_URL`, `CLIENT_URLS`
- `CMS_API_KEY`
- `STORAGE_DRIVER=cloudinary`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `CLOUDINARY_FOLDER=bladefin`
- SMTP / IMAP mail variables
- `EMAIL_WEBHOOK_SECRET`

Multer still accepts the upload. The file is then stored in Cloudinary. Older `/uploads/...` files remain readable from disk locally and GridFS on Vercel.

### Website (`bladefin-web`)

- `NEXT_PUBLIC_API_URL` pointing at the matching API environment, including `/api`
- `NEXT_PUBLIC_CMS_API_KEY` matching the API `CMS_API_KEY`
- `NEXT_PUBLIC_ANALYTICS_ID` on production
- SMTP variables used by `/api/internal/send-email`

## Cloudinary setup

1. Create an account at [https://cloudinary.com/users/register/free](https://cloudinary.com/users/register/free).
2. Open the console: [https://cloudinary.com/console](https://cloudinary.com/console).
3. Go to **Settings → API Keys**.
4. Copy **Cloud name**, **API Key**, and **API Secret**.
5. Put those values in `backend/.env` locally:

```bash
STORAGE_DRIVER=cloudinary
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
CLOUDINARY_FOLDER=bladefin
```

6. Add the same four Cloudinary variables to Vercel project `bladefin-api` for Production, Preview, Development, and preproduction.
7. Redeploy the API after saving the variables.

Do not put the API secret in the frontend or in Git.

## DNS (GoDaddy)

Leave mail records unchanged:

- MX for Google Workspace
- SPF / DKIM / DMARC TXT records

After the domain is moved to the client Vercel team, add:

- Apex `bladefintechnologies.com` → `bladefin-web`
- `www` → `bladefin-web`
- `api.bladefintechnologies.com` → `bladefin-api`
- optional later: `dev`, `staging`, `preprod`, and matching `api-*` hostnames

## GitHub Actions

Workflow: `.github/workflows/ci.yml`

| Event | What runs |
|---|---|
| Pull request | Website lint + production build, API syntax check |
| Push to `dev`, `staging`, `preprod`, `main` | Same checks, then Vercel deploy for that stage |
| **Run workflow** | Checks and deploy for the selected stage |

Add the deploy token once:

1. Sign in to Vercel as a member of `bladefin-technologies`.
2. Create a token at [https://vercel.com/account/tokens](https://vercel.com/account/tokens).
3. In GitHub, open `Ali-BladeAhf/BladefinTechnologies` → **Settings** → **Secrets and variables** → **Actions**.
4. Add secret `VERCEL_TOKEN` with that value.
5. Push this workflow to GitHub, or run **Actions → CI/CD**.

## Atlas

Use the same Atlas cluster locally and on Vercel. Allow Vercel to reach the cluster (network access `0.0.0.0/0`, or Atlas Vercel integration). The database name is `bladefin_cms`.
