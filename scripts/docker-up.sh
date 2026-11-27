#!/usr/bin/env bash
# Start Docker stack on ports that do NOT collide with local npm (3000/5000).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
# shellcheck disable=SC1091
source "$ROOT/scripts/lib/docker-env.sh"

ENV_FILE="$ROOT/.env.docker"
if [[ ! -f "$ENV_FILE" ]]; then
  cp "$ROOT/.env.docker.example" "$ENV_FILE"
  echo "Created .env.docker from example."
  echo "→ Edit .env.docker and set MONGODB_URI_ATLAS, then set MONGO_TARGET=atlas"
  echo "  (recommended so Docker has the same CMS content as production)."
fi

# Re-load after possible create
# shellcheck disable=SC1091
source "$ROOT/scripts/lib/docker-env.sh"

# Guard against old configs that reused npm ports (caused blank pages)
if [[ "${WEB_HOST_PORT}" == "3000" || "${API_HOST_PORT}" == "5000" || "${MONGO_HOST_PORT}" == "27017" ]]; then
  echo "Your .env.docker still uses npm ports (3000/5000/27017)."
  echo "That collides with local npm and caused the blank-site issue."
  echo "→ Update ports to 3100 / 5100 / 27018 (see .env.docker.example), then re-run."
  exit 1
fi

port_in_use() {
  local port="$1"
  if command -v lsof >/dev/null 2>&1; then
    lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1
  else
    return 1
  fi
}

warn_local_npm_running() {
  if port_in_use 3000 || port_in_use 5000; then
    echo "Note: local npm appears to be using 3000 and/or 5000."
    echo "      Docker uses different ports so both can run:"
    echo "        Docker web  → http://localhost:${WEB_HOST_PORT}"
    echo "        Docker api  → http://localhost:${API_HOST_PORT}"
    echo "        Local npm   → http://localhost:3000 + :5000"
  fi
}

for p in "$WEB_HOST_PORT" "$API_HOST_PORT" "$MONGO_HOST_PORT"; do
  if port_in_use "$p"; then
    echo "Port $p is already in use."
    echo "Stop the process using it, or change the port in .env.docker."
    echo "If an old Docker stack is up: ./scripts/docker-down.sh"
    exit 1
  fi
done

if [[ "${MONGO_TARGET:-local}" == "atlas" && -z "${MONGODB_URI_ATLAS:-}" ]]; then
  echo "MONGO_TARGET=atlas but MONGODB_URI_ATLAS is empty in .env.docker"
  echo "→ Paste your Atlas URI, or set MONGO_TARGET=local and run ./scripts/docker-seed.sh after up."
  exit 1
fi

warn_local_npm_running

echo "→ Building & starting Bladefin Docker stack..."
echo "   web=:${WEB_HOST_PORT}  api=:${API_HOST_PORT}  mongo=:${MONGO_HOST_PORT}  mongoTarget=${MONGO_TARGET:-local}"
docker compose --env-file "$ENV_FILE" up --build -d

echo "→ Waiting for API health on :${API_HOST_PORT}..."
for _ in $(seq 1 40); do
  if curl -fsS "http://localhost:${API_HOST_PORT}/api/health" >/dev/null 2>&1; then
    echo "API healthy."
    curl -sS "http://localhost:${API_HOST_PORT}/api/health"
    echo

    # If Docker mongo is empty, seed from Atlas/local when possible
    hero="$(curl -fsS "http://localhost:${API_HOST_PORT}/api/home/hero" 2>/dev/null || true)"
    if [[ "$hero" == *'"data":null'* ]] || [[ "$hero" == *'"data": null'* ]]; then
      echo "→ CMS content looks empty on the Docker API."
      if [[ -n "${MONGODB_URI_ATLAS:-}" || -f "$ROOT/backend/.env" ]]; then
        echo "→ Seeding Docker mongo from Atlas/local…"
        (cd "$ROOT/backend" && node scripts/seed-docker-mongo.js) || {
          echo "Seed skipped/failed. Run later: ./scripts/docker-seed.sh"
        }
        # Restart API so it re-reads DB if it was on local target
        if [[ "${MONGO_TARGET:-local}" == "local" ]]; then
          docker compose --env-file "$ENV_FILE" restart api >/dev/null
          sleep 3
        fi
      else
        echo "  Set MONGODB_URI_ATLAS in .env.docker (MONGO_TARGET=atlas), or run ./scripts/docker-seed.sh"
      fi
    fi

    echo
    echo "Docker site:  http://localhost:${WEB_HOST_PORT}"
    echo "Docker CMS:   http://localhost:${WEB_HOST_PORT}/cms"
    echo "Docker API:   http://localhost:${API_HOST_PORT}/api/health"
    echo
    echo "Local npm (separate): frontend :3000 · backend :5000"
    exit 0
  fi
  sleep 2
done

echo "API did not become healthy in time. Check: docker compose --env-file .env.docker logs api"
exit 1
