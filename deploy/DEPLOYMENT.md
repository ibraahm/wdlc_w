# Server install, deploy and operations

For local development see [SETUP.md](../SETUP.md). For what the services are, see
[README.md](../README.md).

## 1. What runs on the server

Three processes run under PM2 behind nginx: the API, the public website and the admin.
Their names, working directories and start commands are defined in
[`ecosystem.config.js`](../ecosystem.config.js); the Next apps' ports are in the `start`
script of their `package.json`.

| Service | Listens on | Reached by |
|---|---|---|
| API | `127.0.0.1:4000` | the two Next apps only, server-side, through `API_URL` |
| Public website | port 3000 | nginx, on the main domain |
| Admin | port 3002 | nginx, on its own HTTPS hostname |

Browsers never call the API. The website's forms post to the website's own `/api/*`
routes, which forward to the API. So nginx needs no API hostname, and it must not send
`/api` on the website's domain to port 4000.

The examples below assume the repo is at `/var/www/wdlc`.

## 2. Prerequisites

- Node.js 20 or newer and npm
- PostgreSQL, with an empty database and a user that owns it
- `pg_dump` (PostgreSQL client tools) and `curl`
- PM2 (`sudo npm install -g pm2`)
- nginx (or another reverse proxy) terminating TLS

On Ubuntu:

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs postgresql nginx
sudo npm install -g pm2

sudo -u postgres psql <<'SQL'
CREATE DATABASE wdlc;
CREATE USER wdlc_user WITH ENCRYPTED PASSWORD 'CHANGE_ME';
ALTER DATABASE wdlc OWNER TO wdlc_user;
SQL
```

## 3. First install

Clone the repo, then run one of the two installers from the repo root. Both write the env
files with generated secrets, install dependencies, apply migrations, seed the first admin
and starter content, build the three apps, and check that the built API starts and reaches
the database.

**In the terminal:**

```bash
deploy/setup.sh
```

It asks for your domain, database and admin login, and finishes by printing the PM2
command from section 5. It keeps existing env files unless you ask it to recreate them, and
seeding is a yes/no question, so it is safe to re-run after a failure.

**From a browser:**

```bash
node deploy/install-server.js          # then open the link it prints
```

It serves a form at `/installation`, protected by a one-time key printed in the terminal,
streams the install output to the page, and starts the apps with PM2 if PM2 is installed.

After a successful install both write `deploy/.installed` and delete the installer scripts
from the server. The browser installer refuses to start while that marker exists. A later
`git pull` restores the script files; the marker stays.

## 4. Environment files

Each service reads its own file. None are in git, and re-cloning the repo does not bring
them back, so keep a copy somewhere safe after every change.

| File | Generated from | Variables documented in |
|---|---|---|
| `backend/.env` | `deploy/env/backend.env.template` | `backend/.env.example` |
| `apps/web/.env.local` | `deploy/env/web.env.template` | `apps/web/.env.example` |
| `apps/admin/.env.local` | `deploy/env/admin.env.template` | `apps/admin/.env.example` |

The installers generate them. To generate them on their own, run
`deploy/generate-env.sh` (`--force` replaces existing files). Its header lists the
environment variables that pre-answer its questions.

To fill in by hand afterwards, described in the example file: mail settings (`SMTP_*` or
`SENDGRID_API_KEY`) in `backend/.env`.

One value must stay identical across files; the generator takes care of it, a manual edit
has to: `REVALIDATE_SECRET` (web and admin). Each app also holds the other's public
address: `ADMIN_URL` in the web file, `NEXT_PUBLIC_WEB_URL` in the admin file.

After changing an env file, restart with `pm2 restart ecosystem.config.js`; every
variable without the `NEXT_PUBLIC_` prefix (including `API_URL`) is read when the app
starts. `NEXT_PUBLIC_*` values are compiled into the app, and so are the response headers
(`ADMIN_URL` in the web file is one of them), so for those rebuild first:
`npm run build --workspace apps/web` (or `apps/admin`).

## 5. PM2

```bash
pm2 startOrRestart ecosystem.config.js
pm2 save
pm2 startup        # once: run the command it prints so PM2 starts on boot
```

Day to day:

```bash
pm2 status
pm2 logs wdlc-api --lines 50
pm2 restart ecosystem.config.js
curl -s http://127.0.0.1:4000/api/health/ready
```

Servers installed before the scripts used `ecosystem.config.js` have the API registered
as `wdlc-backend`. `deploy/deploy.sh` replaces those processes with the ones defined in
`ecosystem.config.js` the first time it runs.

## 6. nginx

One server block per hostname, each forwarding to the local port. Every block must pass
the client headers below: the apps record the visitor's IP on signed applications and
form submissions, and use it for rate limiting and login lockout.

```nginx
# Public website
server {
  listen 443 ssl;
  server_name example.com;
  # ssl_certificate ...; ssl_certificate_key ...;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}

# Admin
server {
  listen 443 ssl;
  server_name secure.example.com;
  # ssl_certificate ...; ssl_certificate_key ...;
  location / {
    proxy_pass http://127.0.0.1:3002;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Open only ports 80 and 443 in the firewall.

If the site is behind Cloudflare, see `TRUST_CF_HEADERS` in `apps/web/.env.example` and
`apps/admin/.env.example` (set it in both apps). If
requests pass through more than one proxy, see `TRUST_PROXY` in `backend/.env.example`.

## 7. Deploying new code

```bash
cd /var/www/wdlc
deploy/deploy.sh             # deploys main
deploy/deploy.sh my-branch   # or another branch
```

The script, in order:

1. Dumps the database with `pg_dump` and stops if the dump fails or is empty.
2. Pulls the branch, installs dependencies and applies migrations.
3. Stops the two Next apps to free memory, builds all three apps, and starts the Next apps
   again if a build fails. The API keeps serving throughout.
4. Runs the idempotent data scripts listed in the script.
5. Restarts everything from `ecosystem.config.js`, only if every build succeeded.

Settings, as environment variables: `BACKUP_DIR` (default `/var/backups/wdlc`),
`KEEP_BACKUPS` (default 14), `KEEP_APPS_RUNNING=1` to build without stopping the Next apps
on a server with enough memory, and `NODE_OPTIONS` to override the heap cap the script
computes.

The steps themselves are in `deploy/lib/steps.sh`, shared with the installers.

## 8. Backups and recovery

**Database.** `deploy/deploy.sh` leaves a dump in `BACKUP_DIR` before each deploy and
prints the `pg_restore` command for it. That is not a schedule; run your own, for example
from cron:

```bash
pg_dump "postgresql://wdlc_user:PASS@localhost:5432/wdlc" --format=custom --file=/var/backups/wdlc/nightly-$(date +%F).dump
```

Restore with `pg_restore -d <connection string> --clean <file>`.

**Env files.** Copy the three files from section 4 off the server after any change.

**Re-cloning.** The database is separate from the code, so deleting and re-cloning the repo
is safe as long as you put the three env files back. Then run `deploy/deploy.sh`.

**Lost env files.** The data is intact; only `backend/.env` needs the right
`DATABASE_URL`. If the API is still running, its environment can be read from the process:

```bash
pid=$(pgrep -f 'dist/main.js' | head -1)
tr '\0' '\n' < /proc/$pid/environ | grep -Ei 'DATABASE_URL|JWT|SECRET|SMTP|SENDGRID|NOTIFY'
```

Secrets that cannot be recovered can be regenerated (`openssl rand -hex 32`); new JWT
secrets sign everyone out and nothing else.

## 9. Upgrade notes

**Admin roles after upgrading.** The admin has two roles, Administrator (`SUPER_ADMIN`) and
Editor. Accounts stored with an earlier role are not rewritten: `MANAGER` and
`COMPLIANCE_OFFICER` sign in as Editor, while `AUDITOR` and `REGIONAL_OFFICER` cannot sign
in until an Administrator picks a role for them on the Users screen.

**Retiring the agent-network tables — one manual step, before the next deploy.** The models
of the removed agent-network features are gone from `schema.prisma`, and the migration
`20261204000023_drop_retired_agent_network_tables` drops their 26 tables. On this server
those tables still hold their records and are kept on purpose, so the migration must be
recorded as applied **without running it**, once:

```bash
cd /var/www/wdlc/backend && npx prisma migrate resolve --applied 20261204000023_drop_retired_agent_network_tables
```

Until you do, `deploy/deploy.sh` refuses to migrate and repeats this command, so a deploy
cannot drop the data by accident. After it, the tables and their rows stay exactly as they
are, the Prisma client no longer carries them, and a database rebuilt from the migrations
(CI, a new install) ends up without them — which is what keeps the schema and the migration
history in agreement. Audit-log entries written by those features stay readable either way.

If you would rather be rid of the tables, take a dump of them first
(`pg_dump --table=...`), then let the migration run normally with
`npx prisma migrate deploy`.

**Removed website features.** The partners page, the teller application, the generic form
pages and the check-on-a-transfer page redirect permanently to the agent application or
the contact page (`apps/web/next.config.mjs`). Customer menus are stored in the database:
after upgrading, remove any menu item that still points at one of those pages on the
admin's Menus screen (the links keep working through the redirects, but are a wasted hop).
Variables no longer read by the Next apps can be deleted from existing env files:
`ANALYTICS_INGEST_KEY`, `NEXT_PUBLIC_FRESHDESK_WIDGET_ID`,
`NEXT_PUBLIC_ADMIN_GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.

**Maintenance mode.** Settings -> Website -> Maintenance mode replaces the public
site with a 503 notice; the console and the API keep working. To let the team
browse the real site while it is on, set `MAINTENANCE_PASSWORD` (8+ characters)
in `apps/web/.env.local` and restart the web app — the notice then offers a
"Team access" unlock, which sets a signed cookie in that browser for a week.
Leave it empty and no unlock is offered. Changing it signs every unlocked
browser out.

**Pages and the page builder — one line to add on an existing server.** Website -> Pages
in the console controls every page of the site (section "Pages" in the
[README](../README.md)). Its builder shows a live preview by framing one page of the public
site, `/builder-canvas`, and the site only allows that from the console's own address. A
server installed before this feature has no such address in its web env file, so add it,
with the console's public URL, to `apps/web/.env.local`:

```bash
ADMIN_URL="https://admin.example.com"
```

It goes into the response headers when the site is built, so deploy (or rebuild the web app)
after adding it; `deploy/deploy.sh` does both. Without it the builder still edits, saves and
publishes, and says that the live preview could not load. New installs get the line from
`deploy/generate-env.sh`. Nothing else is needed: the migration
`20261231000024_site_pages` adds the two tables on the next deploy, and until someone
changes a page in the console the site serves every page exactly as before.

If the Trust & Safety page had been switched off under Settings -> Website, it stays off:
the migration carries that switch over to the page's row, and the switch itself now lives
on the Pages screen with every other page's.

## 10. Hardening checklist

- [ ] HTTPS on every hostname. The admin login does not work without it: its cookies are
      `secure` in production.
- [ ] Restrict who can reach the admin hostname (VPN, IP allowlist, or proxy-level auth) in
      addition to the app login.
- [ ] Change the seed admin password after the first login, then remove `SEED_ADMIN_*` from
      `backend/.env`.
- [ ] Keep port 4000 and the app ports closed to the internet.
- [ ] Add HSTS at the proxy for the admin hostname. The website sends it itself.
- [ ] Configure mail, or password resets are only written to the log.

## 11. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Admin login succeeds, then returns to `/login` | Cookie not stored: the admin is served over plain HTTP | Serve the admin over TLS |
| Pages error, or the admin keeps returning to `/login` | The API is down or `API_URL` is wrong | `pm2 status`; `API_URL` should be `http://127.0.0.1:4000/api` |
| Website forms fail to submit | nginx sends `/api` on the website's domain to the API | Remove that `location`; the website serves `/api/*` itself (section 1) |
| API won't start, complains about JWT secrets | Placeholder, short or identical secrets | Generate new ones: `openssl rand -hex 32` |
| API won't start, complains about `ADMIN_BASE_URL` | In production it must be an `https://` URL | Fix it in `backend/.env` |
| API won't start, database error | `DATABASE_URL` wrong or migrations not applied | Fix the URL; `cd backend && npx prisma migrate deploy` |
| API won't start, `EADDRINUSE :4000` | A stale process holds the port | `ss -ltnp \| grep 4000`, stop it, then `pm2 restart ecosystem.config.js` |
| Build errors about unknown Prisma fields | Prisma client is stale | `cd backend && npx prisma generate` |
| `git pull` stops on `package-lock.json` | `npm install` rewrote it | `git checkout -- package-lock.json backend/package-lock.json` (`deploy.sh` does this) |
| Emails not sending | Mail not configured, or credentials rejected | Check `SMTP_*` or `SENDGRID_API_KEY`; `pm2 logs wdlc-api` shows "SMTP ready" or the error |
| Signed submissions record `127.0.0.1` as the IP | nginx is not passing the client headers | Add the `proxy_set_header` lines from section 6 |
| The page builder says the live preview did not load | `ADMIN_URL` is missing from `apps/web/.env.local`, was added after the last build, or is not the address the console is opened at | Set it to the console's public URL and rebuild the web app (section 9) |
| Publishing in the admin doesn't update the website | `REVALIDATE_SECRET` differs between web and admin, or `WEB_URL` is wrong | Make them match (section 4) and restart |
| A changed `NEXT_PUBLIC_*` value has no effect | It is compiled in at build time | Rebuild that app, then restart |
