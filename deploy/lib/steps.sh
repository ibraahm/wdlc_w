#!/usr/bin/env bash
#
# The install / migrate / build / start steps shared by deploy/setup.sh,
# deploy/deploy.sh and deploy/install-server.js. Source it from the repo root:
#
#   . deploy/lib/steps.sh
#
# Every function runs from the current directory (the repo root) and returns
# non-zero on the first failing command, whether or not the caller uses `set -e`.

# Dependencies. The backend is not an npm workspace; it has its own lockfile.
wdlc_install_deps() {
  npm install --prefix backend && npm install
}

# Apply pending migrations and regenerate the Prisma client.
wdlc_migrate() {
  ( cd backend && npx prisma migrate deploy && npx prisma generate )
}

# Production builds, one at a time so only one build holds memory at once.
wdlc_build() {
  npm run build --prefix backend \
    && npm run build --workspace apps/web \
    && npm run build --workspace apps/admin
}

# Names of the PM2 processes for the Next apps, space-separated.
wdlc_frontend_names() {
  node -e 'console.log(require("./ecosystem.config.js").frontendNames.join(" "))'
}

# Start or restart every process defined in ecosystem.config.js.
wdlc_pm2_apply() {
  # Servers installed before the scripts used ecosystem.config.js registered
  # the API as wdlc-backend and the Next apps as shell commands under the names
  # used here. Restarting those from this file does not work, and wdlc-backend
  # holds the API port, so remove them once and let them start fresh below.
  if pm2 describe wdlc-backend >/dev/null 2>&1; then
    pm2 delete wdlc-backend >/dev/null 2>&1 || true
    pm2 delete ecosystem.config.js >/dev/null 2>&1 || true
  fi
  # The agent portal was retired; remove its process where it still exists.
  pm2 delete wdlc-portal >/dev/null 2>&1 || true
  pm2 startOrRestart ecosystem.config.js && pm2 save
}

# Prove the built backend boots and reaches the database. If nothing answers
# on the health URL already, start the backend briefly and wait for it.
wdlc_smoke_test() {
  local port health entry pid ready=0 log
  port="$(grep -E '^PORT=' backend/.env 2>/dev/null | head -1 | cut -d= -f2 | tr -d "\"'" || true)"
  health="http://127.0.0.1:${port:-4000}/api/health/ready"

  if curl -fsS --max-time 3 "$health" >/dev/null 2>&1; then
    echo "Backend is already running and reaches the database."
    return 0
  fi

  entry="dist/main.js"; [ -f backend/dist/main.js ] || entry="dist/src/main.js"
  [ -f "backend/$entry" ] || { echo "No backend build found under backend/dist - the build step failed." >&2; return 1; }

  log="$(mktemp)"
  echo "Starting the backend briefly to check it boots and reaches the database..."
  ( cd backend && NODE_ENV=production exec node "$entry" ) >"$log" 2>&1 &
  pid=$!
  for _ in $(seq 1 20); do
    sleep 1
    if curl -fsS --max-time 2 "$health" >/dev/null 2>&1; then ready=1; break; fi
    kill -0 "$pid" 2>/dev/null || break   # process died - stop waiting
  done
  kill "$pid" 2>/dev/null || true
  wait "$pid" 2>/dev/null || true

  if [ "$ready" = 1 ]; then
    rm -f "$log"
    echo "Backend boots and reaches the database."
    return 0
  fi
  echo "The backend did not start. Its last output:" >&2
  tail -15 "$log" >&2 || true
  rm -f "$log"
  echo "Most often this is a wrong database password or host in backend/.env." >&2
  return 1
}
