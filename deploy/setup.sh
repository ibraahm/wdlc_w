#!/usr/bin/env bash
#
# WDLC one-command production setup — friendly edition.
#
#   deploy/setup.sh
#
# Walks you through everything in plain language:
#   1. checks this server has what it needs
#   2. asks a few questions and writes the config files
#   3. downloads the app's building blocks (dependencies)
#   4. prepares the database
#   5. builds the three apps for production
#   6. test-starts the backend to prove everything is wired up
#   7. tells you exactly what's left to do
#
# The install / migrate / build / smoke-test steps themselves live in
# deploy/lib/steps.sh, shared with deploy/deploy.sh.
#
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
. deploy/lib/steps.sh

TOTAL=7
step() { printf '\n\033[1;36m━━ Step %s of %s — %s\033[0m\n' "$1" "$TOTAL" "$2"; }
ok()   { printf '\033[32m  ✔ %s\033[0m\n' "$*"; }
note() { printf '\033[2m  %s\033[0m\n' "$*"; }
warn() { printf '\033[33m  ! %s\033[0m\n' "$*"; }
die()  { printf '\n\033[31m  ✘ %s\033[0m\n' "$*" >&2; exit 1; }

confirm() { # confirm "Question" -> 0 yes / 1 no
  local reply; read -r -p "  $1 [y/N]: " reply || true
  [[ "$reply" =~ ^[Yy] ]]
}

echo
printf '\033[1;36m╔══════════════════════════════════════════════════════════╗\n'
printf '║          WDLC production setup — welcome!                ║\n'
printf '╚══════════════════════════════════════════════════════════╝\033[0m\n'
note "This takes about 5-10 minutes. I'll do the heavy lifting and only"
note "stop when I need an answer from you. You can safely re-run this"
note "script any time — it picks up where things left off."

# ── 1. Preflight ─────────────────────────────────────────────────────────────
step 1 "Checking this server has what it needs"
command -v node >/dev/null || die "Node.js isn't installed. Install Node.js 20 or newer, then re-run me. (On Ubuntu: https://nodejs.org/en/download)"
command -v npm  >/dev/null || die "npm isn't installed (it normally comes with Node.js)."
command -v curl >/dev/null || die "curl isn't installed (needed to test the backend). On Ubuntu: sudo apt install curl"
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
(( NODE_MAJOR >= 20 )) || die "Your Node.js is $(node -v), but version 20+ is required. Please upgrade Node.js and re-run."
ok "Node.js $(node -v) and npm $(npm -v) — good to go"

# ── 2. Environment files ─────────────────────────────────────────────────────
step 2 "Your settings (addresses, database, admin login)"
ENV_FLAG=""
if [[ -f backend/.env || -f apps/web/.env.local ]]; then
  warn "You already have configuration files from a previous run."
  note "Keeping them is the safe choice. Recreating them generates brand-new"
  note "security keys, which logs everyone out (fine before launch)."
  if confirm "Recreate the configuration from scratch?"; then
    ENV_FLAG="--force"
  else
    ok "Keeping your existing configuration."
  fi
fi
if [[ ! -f backend/.env || -n "$ENV_FLAG" ]]; then
  bash deploy/generate-env.sh $ENV_FLAG
fi
[[ -f backend/.env ]] || die "Configuration wasn't created — see the message above, then re-run me."
ok "Configuration files are in place"

# ── 3. Dependencies ──────────────────────────────────────────────────────────
step 3 "Downloading the app's building blocks (this is the slow part)"
note "Grabbing libraries from the internet — a few minutes on first run."
wdlc_install_deps
ok "All dependencies installed"

# ── 4. Database ──────────────────────────────────────────────────────────────
step 4 "Preparing the database"
note "Creating/updating the tables the app needs. Your data is never deleted."
wdlc_migrate || die "Couldn't reach or update the database. Double-check the database password/host you entered (stored in backend/.env), make sure PostgreSQL is running, then re-run me."
ok "Database tables are ready"

echo
note "First time here? Say yes below to create your admin account and the"
note "starter website content. Already did this before? Say no — it's done."
if confirm "Create the admin account + starter content now?"; then
  ( cd backend && npm run db:seed ) || die "Creating the starter data failed — scroll up for the reason, fix it, and re-run me."
  ok "Done — log in with the admin email & password from Step 2"
  warn "Change that password right after your first login."
fi

# ── 5. Production builds ─────────────────────────────────────────────────────
step 5 "Building the three apps for production"
note "Turning the source code into fast, optimized versions. ~2-5 minutes."
wdlc_build
ok "Backend, public website and admin panel built"

# ── 6. Backend smoke test ────────────────────────────────────────────────────
step 6 "Test-starting the engine to prove everything is connected"
wdlc_smoke_test || die "The backend didn't start - see its output above. Fix it and re-run me; everything done so far is saved."
ok "Backend starts cleanly and the database answers — you're wired up"

# ── 7. What's left ───────────────────────────────────────────────────────────
step 7 "You're nearly live — here's the short to-do list"
cat <<'NEXT'

  A) Keep the apps running permanently with pm2 (copy-paste these):

       sudo npm install -g pm2
       pm2 startOrRestart ecosystem.config.js
       pm2 save && pm2 startup

     (pm2 restarts everything automatically after a crash or reboot.)

  B) Point your web server (nginx) at the public website and the admin panel,
     both over https (the admin login silently fails without it).
     Copy-paste-ready nginx config: deploy/DEPLOYMENT.md, section 6.

  C) Firewall: only ports 80 and 443 should be open to the world.
     The app ports stay private (nginx reaches them locally).

  D) Log in to the admin panel, change your password, and you're live!

  Later, to update the site to new code:  deploy/deploy.sh

  Stuck? deploy/DEPLOYMENT.md has a "symptom -> fix" table at the bottom.
NEXT

# ── 8. Self-removal ──────────────────────────────────────────────────────────
# Setup succeeded — mark the server installed and remove the setup scripts so
# they can't be re-run by accident. A future `git pull` restores the files,
# but the marker keeps the browser installer locked out too.
date -u +"%Y-%m-%dT%H:%M:%SZ" > "$ROOT/deploy/.installed"
rm -f "$ROOT/deploy/setup.sh" "$ROOT/deploy/generate-env.sh"
ok "Setup scripts removed from this server (deploy/.installed marker written)."
