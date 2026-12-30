# Bladefin Technologies

Monorepo for the Bladefin public site and CMS.

| App | Stack | Host |
|---|---|---|
| `frontend/` | Next.js 15 | Vercel |
| `backend/` | Express + MongoDB | Vercel |
| Database | MongoDB Atlas | Atlas |
| DNS | GoDaddy | Domain + Google Workspace mail |

GitHub: [Ali-BladeAhf/BladefinTechnologies](https://github.com/Ali-BladeAhf/BladefinTechnologies)  
Vercel team: [bladefin-technologies](https://vercel.com/bladefin-technologies)

---

## Local development (npm)

Ports: **web 3000 · API 5000 · mongo 27017**.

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

Local and Vercel both use MongoDB Atlas (`MONGO_TARGET=atlas`). Uploads are stored in Cloudinary after Multer receives the file. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for Cloudinary keys, environment URLs, and the promotion path.

---

## Docker (local stack)

Docker uses different host ports so it never steals npm’s 3000/5000:

| | npm local | Docker |
|---|---|---|
| Web | `http://localhost:3000` | `http://localhost:3100` |
| API | `http://localhost:5000` | `http://localhost:5100` |
| Mongo | `27017` | `27018` |

```bash
cp .env.docker.example .env.docker
chmod +x scripts/docker-*.sh
./scripts/docker-up.sh
```

Docker is for local development only. Production runs on Vercel.

---

## Environments and CI/CD

GoDaddy holds DNS for `bladefintechnologies.com`. The website and API run on the client Vercel team. GitHub Actions runs checks, then deploys the matching Vercel stage after a successful push.

| Environment | Git branch | Website | API |
|---|---|---|---|
| Local | — | http://localhost:3000 | http://localhost:5000/api |
| Development | `dev` | https://dev.bladefintechnologies.com | https://api-dev.bladefintechnologies.com/api |
| Staging | `staging` | https://staging.bladefintechnologies.com | https://api-staging.bladefintechnologies.com/api |
| Pre-production | `preprod` | https://preprod.bladefintechnologies.com | https://api-preprod.bladefintechnologies.com/api |
| Production | `main` | https://bladefintechnologies.com | https://api.bladefintechnologies.com/api |

Until those custom hostnames are attached, use the current Vercel URLs in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

Promotion path:

1. Open a pull request into `dev`
2. After CI is green, merge to `dev`. Actions then deploys Development.
3. Promote `dev` → `staging` → `preprod` → `main`. Each push deploys that stage.

Do not change GoDaddy MX, SPF, or DMARC records. Those keep Google Workspace mail working.

Full runbook: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)

---

## Ignore rules

- **Git:** `.env`, `.env.*`, `.env.docker`, `node_modules`, `.next`, uploads content — never commit secrets.
- Keep `.env.example` and `.env.docker.example` committed as templates only.
