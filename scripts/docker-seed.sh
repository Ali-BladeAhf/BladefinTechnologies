#!/usr/bin/env bash
# Copy CMS data into Docker mongo (host port from .env.docker, default 27018).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
# shellcheck disable=SC1091
source "$ROOT/scripts/lib/docker-env.sh"

if ! curl -fsS "http://127.0.0.1:${MONGO_HOST_PORT}/" >/dev/null 2>&1; then
  # mongo wire protocol won't answer HTTP; check listen instead
  if command -v lsof >/dev/null 2>&1 && ! lsof -nP -iTCP:"${MONGO_HOST_PORT}" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "Docker mongo is not listening on :${MONGO_HOST_PORT}"
    echo "Start the stack first: ./scripts/docker-up.sh"
    exit 1
  fi
fi

echo "→ Seeding Docker mongo on :${MONGO_HOST_PORT}…"
(cd "$ROOT/backend" && node scripts/seed-docker-mongo.js)

if [[ -f "$ROOT/.env.docker" ]]; then
  docker compose --env-file "$ROOT/.env.docker" restart api >/dev/null || true
fi

echo "Done. Check: curl -s http://localhost:${API_HOST_PORT}/api/home/hero | head -c 200"
