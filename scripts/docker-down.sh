#!/usr/bin/env bash
# Stop Docker stack (safe even if local npm is still running on 3000/5000).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

ENV_FILE="$ROOT/.env.docker"
if [[ -f "$ENV_FILE" ]]; then
  docker compose --env-file "$ENV_FILE" down
else
  docker compose down
fi

echo "Docker stack stopped."
echo "Local npm ports 3000/5000 are untouched — restart backend if it failed to bind earlier:"
echo "  cd backend && npm run dev"
