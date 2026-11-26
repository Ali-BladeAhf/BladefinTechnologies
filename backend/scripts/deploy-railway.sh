#!/usr/bin/env bash
# Bladefin backend -> Railway deploy
# Usage:
#   cd backend
#   CLIENT_URL=https://bladefintechnologies.vercel.app ./scripts/deploy-railway.sh

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"
ENV_FILE="$ROOT_DIR/.env"
SERVICE_NAME="bladefin-api"

echo "=== Bladefin backend -> Railway ==="
echo "Backend: $ROOT_DIR"
echo

read_env() {
  local key="$1"
  local file="$2"
  [[ -f "$file" ]] || return 0
  local line
  line="$(grep -E "^${key}=" "$file" | tail -n 1 || true)"
  [[ -n "$line" ]] || return 0
  printf '%s' "${line#*=}"
}

if ! command -v railway >/dev/null 2>&1; then
  echo "Installing Railway CLI..."
  brew install railway || npm install -g @railway/cli
fi

if ! railway whoami >/dev/null 2>&1; then
  echo "Login with alymehroz512@gmail.com"
  railway login
fi
echo "Logged in: $(railway whoami 2>/dev/null || true)"
echo

if ! railway status >/dev/null 2>&1; then
  echo "Creating project bladefin-backend..."
  railway init --name bladefin-backend --json >/dev/null
else
  echo "Project already linked."
  railway status || true
fi
echo

SERVICE_JSON="$(railway service list --json 2>/dev/null || echo '[]')"
if echo "$SERVICE_JSON" | grep -q "\"name\": \"${SERVICE_NAME}\""; then
  echo "Service exists: ${SERVICE_NAME}"
else
  echo "Creating service: ${SERVICE_NAME}"
  railway add --service "${SERVICE_NAME}" --json
fi
railway service link "${SERVICE_NAME}" >/dev/null 2>&1 || true
echo

MONGODB_URI_ATLAS="${MONGODB_URI_ATLAS:-$(read_env MONGODB_URI_ATLAS "$ENV_FILE")}"
CMS_API_KEY="${CMS_API_KEY:-$(read_env CMS_API_KEY "$ENV_FILE")}"
CLIENT_URL="${CLIENT_URL:-}"
JWT_SECRET="${JWT_SECRET:-}"

if [[ -z "$JWT_SECRET" ]]; then
  EXISTING_JWT="$(read_env JWT_SECRET "$ENV_FILE")"
  if [[ -n "$EXISTING_JWT" && "$EXISTING_JWT" != "change-me-to-a-long-random-string" ]]; then
    JWT_SECRET="$EXISTING_JWT"
  else
    JWT_SECRET="$(openssl rand -hex 32)"
  fi
fi

if [[ -z "$MONGODB_URI_ATLAS" ]]; then
  read -r -p "MONGODB_URI_ATLAS: " MONGODB_URI_ATLAS
fi

if [[ -z "$CLIENT_URL" ]]; then
  echo "Paste Vercel frontend URL (no trailing slash)"
  echo "Example: https://bladefintechnologies.vercel.app"
  read -r -p "CLIENT_URL: " CLIENT_URL
fi

if [[ -z "$CMS_API_KEY" ]]; then
  read -r -p "CMS_API_KEY: " CMS_API_KEY
fi

CLIENT_URL="${CLIENT_URL%/}"

if [[ -z "$MONGODB_URI_ATLAS" || -z "$CLIENT_URL" || -z "$CMS_API_KEY" || -z "$JWT_SECRET" ]]; then
  echo "ERROR: missing required values"
  exit 1
fi

echo "CLIENT_URL=$CLIENT_URL"
echo "CMS_API_KEY=$CMS_API_KEY"
echo "MONGO_TARGET=atlas"
echo

echo "Setting Railway variables..."
# Set one-by-one so URI special chars (&) never break the script
railway variable set --service "$SERVICE_NAME" --skip-deploys NODE_ENV=production
railway variable set --service "$SERVICE_NAME" --skip-deploys MONGO_TARGET=atlas
railway variable set --service "$SERVICE_NAME" --skip-deploys "MONGODB_URI_ATLAS=${MONGODB_URI_ATLAS}"
railway variable set --service "$SERVICE_NAME" --skip-deploys "CLIENT_URL=${CLIENT_URL}"
railway variable set --service "$SERVICE_NAME" --skip-deploys "CMS_API_KEY=${CMS_API_KEY}"
railway variable set --service "$SERVICE_NAME" --skip-deploys "JWT_SECRET=${JWT_SECRET}"
railway variable set --service "$SERVICE_NAME" --skip-deploys JWT_EXPIRES_IN=7d
railway variable set --service "$SERVICE_NAME" --skip-deploys UPLOAD_DIR=uploads
railway variable set --service "$SERVICE_NAME" --skip-deploys MAX_FILE_SIZE_MB=10

echo
echo "Deploying..."
railway up --detach --yes --service "$SERVICE_NAME"

echo
echo "Creating public domain..."
railway domain --service "$SERVICE_NAME" --json || true
LIST_JSON="$(railway domain list --service "$SERVICE_NAME" --json 2>/dev/null || true)"
echo "$LIST_JSON"

PUBLIC_URL="$(printf '%s' "$LIST_JSON" | grep -Eo 'https://[a-zA-Z0-9.-]+\.up\.railway\.app' | head -n 1 || true)"
if [[ -z "$PUBLIC_URL" ]]; then
  HOST="$(printf '%s' "$LIST_JSON" | grep -Eo '[a-zA-Z0-9.-]+\.up\.railway\.app' | head -n 1 || true)"
  if [[ -n "$HOST" ]]; then
    PUBLIC_URL="https://${HOST}"
  fi
fi

echo
echo "=== Deploy submitted ==="
if [[ -n "$PUBLIC_URL" ]]; then
  echo "Public API: ${PUBLIC_URL}"
  echo "Health:     ${PUBLIC_URL}/api/health"
  echo
  echo "Wait 1-2 min, then run:"
  echo "  curl -s ${PUBLIC_URL}/api/health"
  echo
  echo "Then in Vercel Environment Variables (type=Config):"
  echo "  NEXT_PUBLIC_API_URL=${PUBLIC_URL}/api"
else
  echo "Open Railway dashboard -> bladefin-api -> Settings -> Networking"
  echo "Generate domain, then set NEXT_PUBLIC_API_URL in Vercel."
fi
echo "Done."
