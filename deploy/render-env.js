#!/usr/bin/env node
/**
 * Writes the production env files from deploy/env/*.template. The one
 * implementation of placeholder substitution and secret generation, used by
 * deploy/generate-env.sh (terminal prompts) and deploy/install-server.js
 * (browser form).
 *
 *   node deploy/render-env.js [--force]   inputs come from the environment:
 *     DATABASE_URL, PUBLIC_WEB_URL, PUBLIC_ADMIN_URL, SEED_ADMIN_EMAIL  (required)
 *     SEED_ADMIN_PASSWORD   (empty = generate one and print it)
 *     INTERNAL_API_URL      (default below)
 *
 *   node deploy/render-env.js --check
 *     Fails if a template and its app's .env.example list different variables,
 *     or a template uses a placeholder this file does not fill. Run in CI.
 *
 * Zero npm dependencies.
 */
'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

// template -> generated file -> the app's documented example (same variables).
const ENV_FILES = [
  { template: 'deploy/env/backend.env.template', target: 'backend/.env', example: 'backend/.env.example' },
  { template: 'deploy/env/web.env.template', target: 'apps/web/.env.local', example: 'apps/web/.env.example' },
  { template: 'deploy/env/admin.env.template', target: 'apps/admin/.env.local', example: 'apps/admin/.env.example' },
];

const INPUTS = ['DATABASE_URL', 'PUBLIC_WEB_URL', 'PUBLIC_ADMIN_URL', 'SEED_ADMIN_EMAIL'];
// Each is generated once per run, so a secret used by several apps
// (REVALIDATE_SECRET, ANALYTICS_INGEST_KEY) gets the same value in each file.
const SECRETS = [
  'ADMIN_JWT_SECRET', 'AGENT_JWT_SECRET', 'JWT_SECRET', 'HUMAN_VERIFICATION_SECRET',
  'REVALIDATE_SECRET', 'ANALYTICS_INGEST_KEY', 'ANALYTICS_IP_SALT',
];
const DERIVED = ['INTERNAL_API_URL', 'CORS_ORIGIN', 'SEED_ADMIN_PASSWORD'];
const PLACEHOLDER = /@@([A-Z0-9_]+)@@/g;

const hex32 = () => crypto.randomBytes(32).toString('hex');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function origin(url) {
  try { return new URL(url).origin; } catch { return url; }
}

/**
 * Fill the placeholders and write the three env files (mode 600).
 * Returns { vars, generatedPassword } - generatedPassword is set only when
 * SEED_ADMIN_PASSWORD was not supplied.
 */
function renderEnvFiles(input, { force = false } = {}) {
  for (const k of INPUTS) {
    if (!input[k]) throw new Error(`${k} is required.`);
  }
  if (!force) {
    const existing = ENV_FILES.map((f) => f.target).filter((t) => fs.existsSync(path.join(ROOT, t)));
    if (existing.length) throw new Error(`${existing.join(', ')} already exist. Re-run with --force to replace them.`);
  }

  const generatedPassword = input.SEED_ADMIN_PASSWORD ? null : hex32().slice(0, 20) + '!Aa1';
  const vars = {
    DATABASE_URL: input.DATABASE_URL,
    PUBLIC_WEB_URL: input.PUBLIC_WEB_URL,
    PUBLIC_ADMIN_URL: input.PUBLIC_ADMIN_URL,
    SEED_ADMIN_EMAIL: input.SEED_ADMIN_EMAIL,
    SEED_ADMIN_PASSWORD: input.SEED_ADMIN_PASSWORD || generatedPassword,
    // The Next apps reach the API server-side on loopback; the port is the
    // API's PORT in ecosystem.config.js.
    INTERNAL_API_URL: input.INTERNAL_API_URL || 'http://127.0.0.1:4000/api',
    CORS_ORIGIN: [origin(input.PUBLIC_WEB_URL), origin(input.PUBLIC_ADMIN_URL)].join(','),
  };
  for (const k of SECRETS) vars[k] = hex32();

  const rendered = ENV_FILES.map(({ template, target }) => {
    const text = read(template).replace(PLACEHOLDER, (m, k) => {
      if (!(k in vars)) throw new Error(`${template} uses unknown placeholder ${m}`);
      return vars[k];
    });
    return [target, text];
  });
  for (const [target, text] of rendered) {
    const dest = path.join(ROOT, target);
    fs.writeFileSync(dest, text, { mode: 0o600 });
    fs.chmodSync(dest, 0o600); // mode above only applies when the file is new
  }
  return { vars, generatedPassword, written: rendered.map(([t]) => t) };
}

// Variable names a file sets, including optional ones left commented out
// (`# NAME=value`).
function variableNames(text) {
  const names = new Set();
  for (const line of text.split('\n')) {
    const m = /^#?\s?([A-Z][A-Z0-9_]*)=/.exec(line);
    if (m) names.add(m[1]);
  }
  return names;
}

function check() {
  const known = new Set([...INPUTS, ...SECRETS, ...DERIVED]);
  const problems = [];
  for (const { template, example } of ENV_FILES) {
    const tpl = read(template);
    const a = variableNames(tpl), b = variableNames(read(example));
    for (const n of a) if (!b.has(n)) problems.push(`${n} is in ${template} but not in ${example}`);
    for (const n of b) if (!a.has(n)) problems.push(`${n} is in ${example} but not in ${template}`);
    for (const m of tpl.matchAll(PLACEHOLDER)) {
      if (!known.has(m[1])) problems.push(`${template} uses unknown placeholder ${m[0]}`);
    }
  }
  return problems;
}

module.exports = { renderEnvFiles, ENV_FILES };

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.includes('--check')) {
    const problems = check();
    if (problems.length) {
      console.error('Env templates are out of sync:\n  ' + problems.join('\n  '));
      process.exit(1);
    }
    console.log('Env templates and examples list the same variables.');
  } else {
    try {
      const { generatedPassword, written } = renderEnvFiles(process.env, { force: args.includes('--force') });
      for (const t of written) console.log(`  wrote ${t}`);
      if (generatedPassword) {
        console.log(`\n  Admin password : ${generatedPassword}`);
        console.log('  WRITE THIS PASSWORD DOWN NOW - it is shown only this once.');
      }
    } catch (err) {
      console.error(`ERROR: ${err.message}`);
      process.exit(1);
    }
  }
}
