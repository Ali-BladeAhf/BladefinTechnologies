# Bladefin Technologies (v2)

Monorepo for the Bladefin public site + CMS:

| App | Stack | Production |
|---|---|---|
| `frontend/` | Next.js 15 | [Vercel](https://bladefintechnologies.com) |
| `backend/` | Express + MongoDB | Render + MongoDB Atlas |


---

## Local development (npm)

Use this for day-to-day coding. Ports: **web 3000 · API 5000 · mongo 27017**.

```bash
# Terminal 1 — API
cd backend
cp .env.example .env   # first time only
npm install
npm run dev            # http://localhost:5000

# Terminal 2 — Web
cd frontend
cp .env.example .env   # first time only
npm install
npm run dev            # http://localhost:3000
```

`MONGO_TARGET` in `backend/.env`: `local` | `atlas` | `both`

---

## Docker (daily local stack)

Docker uses **different host ports** so it never steals npm’s 3000/5000:

| | npm local | Docker |
|---|---|---|
| Web | `http://localhost:3000` | `http://localhost:3100` |
| API | `http://localhost:5000` | `http://localhost:5100` |
| Mongo | `27017` | `27018` |

```bash
# First time
cp .env.docker.example .env.docker
# Recommended: set MONGODB_URI_ATLAS and MONGO_TARGET=atlas
# so the Docker API has the same CMS content as production.

chmod +x scripts/docker-*.sh
./scripts/docker-up.sh

# Site / CMS / health
open http://localhost:3100
open http://localhost:3100/cms
curl -s http://localhost:5100/api/health

# If you use MONGO_TARGET=local and content is empty:
./scripts/docker-seed.sh

# Status / logs / stop
./scripts/docker-status.sh
docker compose --env-file .env.docker logs -f api
./scripts/docker-down.sh
```

**Do not point npm frontend at Docker API (or the reverse) unless ports match.**  
A blank public page with only the navbar usually means the API DB has no page sections — check `./scripts/docker-status.sh` and `/api/home/hero`.

---

## Production deploy (GitHub Actions)

GoDaddy holds the DNS for `bladefintechnologies.com`. The website itself runs on Vercel, and the GoDaddy `A` / `www` records already send visitors there. The `production` environment in GitHub Actions publishes a new build to that same domain. It does not edit GoDaddy, so Google Workspace mail (MX, SPF, DMARC) stays as it is.

Workflow file: `.github/workflows/ci-cd.yml`

| When | What runs |
|---|---|
| Pull request, and every push | Install, lint, website production build, API syntax check |
| **Actions → CI/CD → Run workflow** on `main` | Those checks, then deploy |
| Push to `main` after `AUTO_DEPLOY` is `true` | Those checks, then deploy |

### One-time setup

1. Open the GitHub repo → **Settings → Environments → New environment**.
2. Name it exactly `production`.
3. Under **Environment secrets**, add `VERCEL_TOKEN`.
   Create the token in Vercel → **Account Settings → Tokens** → name it `github-actions-production`. Scope it to the Bladefin team.
4. Optional API deploy: in Render, open the API service → **Settings → Deploy Hook**, create a hook, and add the URL as the environment secret `RENDER_DEPLOY_HOOK`. Until that secret exists, the website still deploys and the API step is skipped.
5. Optional automatic deploy: **Settings → Secrets and variables → Actions → Variables → New repository variable**. Name `AUTO_DEPLOY`, value `true`. Leave this unset if you want to deploy only when you click **Run workflow**.

### Run a deploy

1. Push your changes to `main` (open a pull request first when you want the checks before merge).
2. GitHub → **Actions**.
3. Select **CI/CD** in the left sidebar.
4. Click **Run workflow**, choose branch `main`, then **Run workflow**.
5. Approve the run if you turned on required reviewers for the `production` environment.
6. Open the **Deploy production** job. A green run means https://bladefintechnologies.com is serving that commit.

Vercel project used by the deploy job: `bladefintechnologies` (`prj_Ub9b0yQMDJfLafiBLTJGyG0Y4RjD`).

## Ignore rules

- **Git:** `.env`, `.env.*`, `.env.docker`, `node_modules`, `.next`, uploads content — never commit secrets.
- **npm:** same secrets + build/dev tooling excluded via each package `.npmignore`.
- Keep `.env.example` and `.env.docker.example` committed as templates only.
