#!/usr/bin/env bash
# Load .env.docker into the current shell (safe for KEY=value lines).
# Usage: source scripts/lib/docker-env.sh

_bladefin_load_docker_env() {
  local root env_file
  root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
  env_file="${BLADEFIN_DOCKER_ENV:-$root/.env.docker}"

  if [[ ! -f "$env_file" ]]; then
    return 0
  fi

  # Export KEY=VALUE lines; skip comments/blank. Do not eval arbitrary code.
  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line%$'\r'}"
    [[ -z "$line" || "$line" =~ ^[[:space:]]*# ]] && continue
    if [[ "$line" =~ ^([A-Za-z_][A-Za-z0-9_]*)=(.*)$ ]]; then
      local key="${BASH_REMATCH[1]}"
      local val="${BASH_REMATCH[2]}"
      # Strip matching surrounding quotes
      if [[ "$val" =~ ^\"(.*)\"$ ]]; then
        val="${BASH_REMATCH[1]}"
      elif [[ "$val" =~ ^\'(.*)\'$ ]]; then
        val="${BASH_REMATCH[1]}"
      fi
      export "$key=$val"
    fi
  done < "$env_file"
}

_bladefin_load_docker_env

# Defaults (must not collide with local npm: 3000 / 5000 / 27017)
: "${WEB_HOST_PORT:=3100}"
: "${API_HOST_PORT:=5100}"
: "${MONGO_HOST_PORT:=27018}"
: "${NEXT_PUBLIC_API_URL:=http://localhost:${API_HOST_PORT}/api}"
: "${CLIENT_URL:=http://localhost:${WEB_HOST_PORT}}"
