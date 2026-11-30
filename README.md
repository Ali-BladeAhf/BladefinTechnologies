# Bladefin Technologies (v2)

Monorepo for the Bladefin public site + CMS:

| App | Stack | Production |
|---|---|---|
| `frontend/` | Next.js 15 | [Vercel](https://bladefintechnologies.vercel.app) |
| `backend/` | Express + MongoDB | Self-hosted / your API host |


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

## Ignore rules

- **Git:** `.env`, `.env.*`, `.env.docker`, `node_modules`, `.next`, uploads content — never commit secrets.
- **npm:** same secrets + build/dev tooling excluded via each package `.npmignore`.
- Keep `.env.example` and `.env.docker.example` committed as templates only.
