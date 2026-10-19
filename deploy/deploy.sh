#!/usr/bin/env bash
#
# WDLC production deploy — with a verified database backup first.
#
#   Usage:  ./deploy/deploy.sh [branch]     (default: main)
#   e.g.:   cd /var/www/wdlc && ./deploy/deploy.sh
#           cd /var/www/wdlc && ./deploy/deploy.sh claude/code-review-improvements-smemf1
#
# Behavior:
#   1. pg_dump the database (compressed, restorable with pg_restore) and verify
#      it before anything else touches the box. Deploy aborts if backup fails.
#   2. Pull, install, migrate, generate, build ALL FOUR apps.
#   3. Restart pm2 processes only after every build succeeded (set -e), so a
#      failed build never takes down the running site.
#
# Override defaults via env: BACKUP_DIR, KEEP_BACKUPS.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BRANCH="${1:-main}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/wdlc}"
KEEP_BACKUPS="${KEEP_BACKUPS:-14}"

cd "$ROOT"
echo "==> Deploying branch '$BRANCH' from $ROOT"

# ── 1. Database backup (abort the whole deploy if this fails) ────────────────
DATABASE_URL="$(grep -E '^DATABASE_URL=' backend/.env | head -1 | cut -d= -f2- | tr -d '"' | tr -d "'")"
if [ -z "$DATABASE_URL" ]; then
  echo "ERROR: DATABASE_URL not found in backend/.env — refusing to deploy without a backup." >&2
  exit 1
fi

# Prisma connection strings carry Prisma-only query params (?schema=public,
# connection_limit, …) that libpq/pg_dump rejects. Strip those, keep the rest
# (e.g. sslmode).
strip_prisma_params() {
  local url="$1" base="${1%%\?*}"
  [ "$base" = "$url" ] && { printf '%s' "$url"; return; }
  local query="${url#*\?}" keep=() p
  IFS='&' read -r -a parts <<< "$query"
  for p in "${parts[@]}"; do
    case "$p" in
      schema=*|connection_limit=*|pool_timeout=*|pgbouncer=*|socket_timeout=*|statement_cache_size=*) ;;
      *) keep+=("$p") ;;
    esac
  done
  if [ "${#keep[@]}" -gt 0 ]; then printf '%s?%s' "$base" "$(IFS='&'; printf '%s' "${keep[*]}")"; else printf '%s' "$base"; fi
}
PG_URL="$(strip_prisma_params "$DATABASE_URL")"

mkdir -p "$BACKUP_DIR"
BACKUP_FILE="$BACKUP_DIR/wdlc-$(date +%Y%m%d-%H%M%S).dump"
echo "==> Backing up database to $BACKUP_FILE"
pg_dump "$PG_URL" --format=custom --file="$BACKUP_FILE"
[ -s "$BACKUP_FILE" ] || { echo "ERROR: backup file is empty — aborting deploy." >&2; exit 1; }
echo "    backup OK ($(du -h "$BACKUP_FILE" | cut -f1)) — restore with: pg_restore -d <DATABASE_URL> --clean $BACKUP_FILE"

# Keep only the newest $KEEP_BACKUPS backups.
ls -1t "$BACKUP_DIR"/wdlc-*.dump 2>/dev/null | tail -n +$((KEEP_BACKUPS + 1)) | xargs -r rm -f

# ── 2. Code update ────────────────────────────────────────────────────────────
# npm install may rewrite the lockfile locally; restore it so the pull is clean.
git checkout -- backend/package-lock.json package-lock.json 2>/dev/null || true
git fetch origin "$BRANCH"
git checkout "$BRANCH"
git pull origin "$BRANCH"

# ── 3. Dependencies, migrations, builds ──────────────────────────────────────
npm install --prefix backend
npm install

(cd backend && npx prisma migrate deploy && npx prisma generate)

# On a memory-limited server the build must not compete with the running app
# for RAM - that is what makes it "hang" (the live Next apps hold most of the
# memory, so the build thrashes swap). So free the memory first: stop the three
# Next apps for the duration of the build (the API keeps serving), then restart
# them afterwards. A trap restarts them even if the build fails, so a bad build
# never leaves the frontends down.
#
# Set KEEP_APPS_RUNNING=1 to skip this (e.g. if the server has ample RAM/swap
# and you want a zero-downtime build).
BUILD_APPS="wdlc-web wdlc-admin"
BUILD_OK=0
if [ "${KEEP_APPS_RUNNING:-0}" != "1" ]; then
  echo "==> Freeing memory for the build: stopping $BUILD_APPS (API stays up)"
  pm2 stop $BUILD_APPS >/dev/null 2>&1 || true
  # If the build fails, bring the frontends back so the site isn't left down.
  trap 'if [ "$BUILD_OK" != "1" ]; then echo "==> Build failed - restarting frontends"; pm2 start $BUILD_APPS >/dev/null 2>&1 || pm2 restart $BUILD_APPS >/dev/null 2>&1 || true; fi' EXIT
fi

# Cap Node's heap to ~75% of AVAILABLE memory (measured now that the apps are
# stopped) so it garbage-collects within the free pool instead of thrashing.
# Override by exporting NODE_OPTIONS yourself.
if [ -z "${NODE_OPTIONS:-}" ]; then
  AVAIL_MB="$(free -m 2>/dev/null | awk '/^Mem:/{print $7}')"
  case "$AVAIL_MB" in ''|*[!0-9]*|0) AVAIL_MB="$(free -m 2>/dev/null | awk '/^Mem:/{print $2}')" ;; esac
  if [ -n "$AVAIL_MB" ] && [ "$AVAIL_MB" -gt 0 ]; then
    export NODE_OPTIONS="--max-old-space-size=$(( AVAIL_MB * 3 / 4 ))"
    echo "==> NODE_OPTIONS=$NODE_OPTIONS  (heap capped to 75% of ${AVAIL_MB}MB available)"
  fi
fi

# Build one app at a time so only one Next build holds memory at once.
npm run build --prefix backend
npm run build --workspace apps/web
npm run build --workspace apps/admin
BUILD_OK=1

# ── 3b. Data backfills (idempotent; non-fatal so they never block a deploy) ──
# Recompute agent DD document statuses so changes to the status/cadence logic
# (e.g. risk-based recheck intervals) apply immediately instead of waiting for
# the nightly cron. Only rows whose status changed are written.
npm run backfill:dd --prefix backend \
  || echo "WARNING: DD status backfill failed - the nightly cron will recompute. Continuing."
# One-time menu cleanup after the Oct 2026 page consolidation (no-op once applied).
npm run nav:consolidate --prefix backend \
  || echo "WARNING: menu consolidation failed - menus still work via redirects. Continuing."
npm run content:cleanup --prefix backend \
  || echo "WARNING: content cleanup failed - only page descriptions are affected. Continuing."
# One-time: ten News & Press drafts for review (never published automatically).
npm run news:drafts --prefix backend \
  || echo "WARNING: adding news drafts failed. Continuing."

# ── 4. Restart (only reached when every build above succeeded) ───────────────
# Restarts the API and brings the frontends (stopped for the build) back up.
pm2 restart wdlc-api wdlc-web wdlc-admin
# The agent portal was retired (kept on the archive/portal branch); remove its
# process from servers that still have it so it stops holding memory.
pm2 delete wdlc-portal >/dev/null 2>&1 || true
pm2 save
trap - EXIT   # builds + restart succeeded; drop the failure-recovery trap

echo "==> Deploy complete: $(git rev-parse --short HEAD) on '$BRANCH'. Backup: $BACKUP_FILE"
