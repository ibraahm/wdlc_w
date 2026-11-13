import Joi from 'joi';

/**
 * Boot-time environment validation. Fails fast with a clear message if a
 * required variable is missing or malformed, rather than surfacing as a runtime
 * 500 deep in a request. Production tightens several rules (real secrets, a
 * Postgres URL, the admin secret set on its own).
 *
 * `isProd` is decided when this file is first imported, which is before
 * backend/.env is loaded - so the production rules apply only when NODE_ENV is
 * set in the real process environment (pm2 does this).
 */
const isProd = process.env.NODE_ENV === 'production';

const PLACEHOLDERS = [
  'change-me-to-a-long-random-string',
  'change-me-admin-secret-openssl-rand-hex-32',
];

// Each secret is OPTIONAL at the field level - the cross-field .custom() below
// enforces presence. In development a shared JWT_SECRET fallback is allowed; in
// production ADMIN_JWT_SECRET itself is required. When a secret IS provided in
// production it must be long and not a known placeholder.
const secretField = isProd
  ? Joi.string()
      .min(32)
      .invalid(...PLACEHOLDERS)
      .optional()
  : Joi.string().min(8).optional();

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'test', 'production').optional(),
  PORT: Joi.number().port().optional(),
  // Loopback unless the API is intentionally exposed; see main.ts.
  BIND_HOST: Joi.string().allow('').optional(),
  // A hop count or an Express trust-proxy list; see main.ts.
  TRUST_PROXY: Joi.string().allow('').optional(),

  DATABASE_URL: isProd
    ? Joi.string().uri({ scheme: ['postgres', 'postgresql'] }).required()
    : Joi.string().required(),

  // JWT_SECRET is a development fallback for ADMIN_JWT_SECRET. Presence is
  // enforced in the cross-field check below.
  JWT_SECRET: secretField,
  ADMIN_JWT_SECRET: secretField,

  // Public base URL used to build links in emails (reset, invites). In
  // production it MUST be a real https URL - a localhost fallback would
  // silently send users broken/insecure links.
  ADMIN_BASE_URL: isProd
    ? Joi.string().uri({ scheme: ['https'] }).required()
    : Joi.string().uri().optional(),

  LOG_LEVEL: Joi.string()
    .valid('fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent', '')
    .optional(),
  CORS_ORIGIN: Joi.string().allow('').optional(),
  SEED_ADMIN_EMAIL: Joi.string().email().allow('').optional(),
  SEED_ADMIN_PASSWORD: Joi.string().allow('').optional(),

  HUMAN_VERIFICATION_SECRET: secretField.allow('').optional(),
  HUMAN_VERIFICATION_TTL_SECONDS: Joi.number().integer().min(60).max(3600).optional(),
  SENDGRID_API_KEY: Joi.string().allow('').optional(),
  SENDGRID_FROM_EMAIL: Joi.string().email().allow('').optional(),
  SMTP_HOST: Joi.string().allow('').optional(),
  SMTP_PORT: Joi.number().port().optional(),
  SMTP_SECURE: Joi.boolean().truthy('true').truthy('1').falsy('false').falsy('0').optional(),
  SMTP_USER: Joi.string().allow('').optional(),
  SMTP_PASS: Joi.string().allow('').optional(),
  SMTP_FROM_EMAIL: Joi.string().email().allow('').optional(),
  SMTP_FROM_NAME: Joi.string().allow('').optional(),
  AGENT_APPLICATION_NOTIFY_EMAIL: Joi.string().email().allow('').optional(),
  APPLICATION_NOTIFY_EMAIL: Joi.string().email().allow('').optional(),

  // Google sign-in for the admin console (optional). When unset, the feature is
  // disabled end-to-end and password login is unaffected. GOOGLE_CLIENT_ID is
  // the older name, read when ADMIN_GOOGLE_CLIENT_ID is unset.
  ADMIN_GOOGLE_CLIENT_ID: Joi.string().allow('').optional(),
  GOOGLE_CLIENT_ID: Joi.string().allow('').optional(),

  ANALYTICS_INGEST_KEY: Joi.string().allow('').optional(),
  ANALYTICS_IP_SALT: Joi.string().allow('').optional(),
  GEO_COUNTRY_HEADER: Joi.string().allow('').optional(),
  GEOIP_DB_PATH: Joi.string().allow('').optional(),

  // "1" logs the IP / user agent received with each public signed submission.
  SIGNER_METADATA_DEBUG: Joi.string().allow('').optional(),
})
  // In production the shared JWT_SECRET fallback is not accepted for signing
  // admin sessions.
  .custom((value, helpers) => {
    if (isProd && !value.ADMIN_JWT_SECRET) {
      return helpers.message({ custom: 'Set ADMIN_JWT_SECRET in production (the shared JWT_SECRET fallback is not allowed)' });
    }
    if (!value.ADMIN_JWT_SECRET && !value.JWT_SECRET) {
      return helpers.message({ custom: 'ADMIN_JWT_SECRET (or JWT_SECRET) must be set' });
    }
    return value;
  })
  .unknown(true);
