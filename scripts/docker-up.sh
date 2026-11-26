#!/usr/bin/env bash
# Daily local stack: build + start + health check
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ENV_FILE="$ROOT/.env.docker"
if [[ ! -f "$ENV_FILE" ]]; then
  cp "$ROOT/.env.docker.example" "$ENV_FILE"
  echo "Created .env.docker from example — edit secrets if needed."
fi

echo "→ Building & starting Bladefin stack..."
docker compose --env-file "$ENV_FILE" up --build -d

echo "→ Waiting for API health..."
for i in $(seq 1 30); do
  if curl -fsS "http://localhost:${API_HOST_PORT:-5000}/api/health" >/dev/null 2>&1; then
    echo "API healthy."
    curl -sS "http://localhost:${API_HOST_PORT:-5000}/api/health"
    echo
    echo "Web: http://localhost:${WEB_HOST_PORT:-3000}"
    echo "CMS: http://localhost:${WEB_HOST_PORT:-3000}/cms"
    exit 0
  fi
  sleep 2
done

echo "API did not become healthy in time. Check: docker compose logs api"
exit 1
