#!/usr/bin/env bash
# Show Docker vs local npm port ownership (helps diagnose blank pages).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck disable=SC1091
source "$ROOT/scripts/lib/docker-env.sh" 2>/dev/null || true

show_port() {
  local label="$1" port="$2"
  printf '%-22s :%-5s → ' "$label" "$port"
  if command -v lsof >/dev/null 2>&1; then
    local who
    who="$(lsof -nP -iTCP:"$port" -sTCP:LISTEN 2>/dev/null | awk 'NR==2{print $1" pid="$2}' || true)"
    if [[ -n "$who" ]]; then
      echo "$who"
    else
      echo "(free)"
    fi
  else
    echo "(lsof unavailable)"
  fi
}

echo "Bladefin ports"
echo "──────────────"
show_port "Local npm web" 3000
show_port "Local npm API" 5000
show_port "Local mongo" 27017
show_port "Docker web" "${WEB_HOST_PORT:-3100}"
show_port "Docker API" "${API_HOST_PORT:-5100}"
show_port "Docker mongo" "${MONGO_HOST_PORT:-27018}"
echo
echo "Tip: use Docker at http://localhost:${WEB_HOST_PORT:-3100}"
echo "     use npm local at http://localhost:3000 (API :5000)"
