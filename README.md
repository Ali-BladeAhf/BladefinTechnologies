# Bladefin Technologies (v2)

Monorepo for the Bladefin public site + CMS:

| App | Stack | Production |
|---|---|---|
| `frontend/` | Next.js 15 | [Vercel](https://bladefintechnologies.vercel.app) |
| `backend/` | Express + MongoDB | [Railway](https://bladefin-api-production.up.railway.app) |

---

## Local development (npm)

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

```bash
# First time
cp .env.docker.example .env.docker

# Start (build + health check)
chmod +x scripts/docker-up.sh scripts/docker-down.sh
./scripts/docker-up.sh

# Or manually:
docker compose --env-file .env.docker up --build -d
curl -s http://localhost:5000/api/health
open http://localhost:3000
open http://localhost:3000/cms

# Logs / stop
docker compose --env-file .env.docker logs -f api
./scripts/docker-down.sh
```

---

## Railway (production API) — daily commands

```bash
cd backend

# Status / logs
railway status
railway logs --service bladefin-api

# Redeploy current folder
railway up --detach --yes --service bladefin-api

# Or full helper (sets env if needed)
CLIENT_URL=https://bladefintechnologies.vercel.app ./scripts/deploy-railway.sh
```

### Smoke tests after deploy

```bash
curl -s https://bladefin-api-production.up.railway.app/api/health
curl -s https://bladefin-api-production.up.railway.app/api/home | head -c 200
curl -s -H "Origin: https://bladefintechnologies.vercel.app" \
  -D - -o /dev/null \
  https://bladefin-api-production.up.railway.app/api/health
```

Expected health body:

```json
{"success":true,"message":"Bladefin CMS API is running"}
```

---

## Ignore rules

- **Git:** `.env`, `.env.*`, `.env.docker`, `node_modules`, `.next`, uploads content, `.railway/` — never commit secrets.
- **npm:** same secrets + build/dev tooling excluded via each package `.npmignore`.
- Keep `.env.example` and `.env.docker.example` committed as templates only.
