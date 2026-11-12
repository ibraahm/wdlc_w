import { Injectable } from '@nestjs/common';

type Env = Record<string, string | undefined>;

/** Where mail comes from and application notices go unless the environment says otherwise. */
const COMPANY_INBOX = 'info@worlddirectlink.com';

function boolEnv(value: string | undefined, fallback: boolean) {
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes'].includes(value.toLowerCase());
}

/**
 * The application's settings, read from the environment once. This is the only
 * place that reads `process.env`; everything else takes an AppConfig. Fields
 * typed `string | undefined` are "as configured" (used by the system report);
 * the rest already have their defaults applied.
 */
@Injectable()
export class AppConfig {
  readonly nodeEnv: string;
  readonly isProd: boolean;
  readonly port: number;
  readonly bindHost: string;
  /** Express `trust proxy` value: a hop count, or a list such as "loopback, 10.0.0.0/8". */
  readonly trustProxy: number | string;
  readonly corsOrigin: string | undefined;
  readonly logLevel: string;

  private readonly sharedJwtSecret: string | undefined;
  private readonly ownAdminJwtSecret: string | undefined;
  private readonly ownAgentJwtSecret: string | undefined;
  /** Set only when the captcha has its own secret rather than borrowing a JWT one. */
  readonly humanVerificationOwnSecret: string | undefined;
  readonly humanVerificationTtlMs: number;

  /** Empty string when Google sign-in is off for that portal. */
  readonly adminGoogleClientId: string;
  readonly agentGoogleClientId: string;

  readonly smtp: { host: string; port: number; secure: boolean; user: string | undefined; pass: string } | null;
  readonly sendgridApiKey: string | undefined;
  readonly mailFromEmail: string | undefined;
  private readonly mailFromName: string;
  readonly applicationNotifyEmail: string | undefined;

  readonly adminBaseUrl: string | undefined;
  private readonly portalBaseUrl: string | undefined;
  readonly agentPortalEnabled: boolean;

  readonly analyticsIngestKey: string | undefined;
  readonly analyticsIpSalt: string;
  readonly geoCountryHeader: string | undefined;
  readonly geoipDbPath: string | undefined;

  readonly signerMetadataDebug: boolean;

  constructor(env: Env = process.env) {
    this.nodeEnv = env.NODE_ENV || 'development';
    this.isProd = env.NODE_ENV === 'production';
    this.port = parseInt(env.PORT || '4000', 10);
    this.bindHost = env.BIND_HOST || '127.0.0.1';
    const trust = env.TRUST_PROXY;
    this.trustProxy = trust ? (/^\d+$/.test(trust.trim()) ? Number(trust.trim()) : trust) : this.isProd ? 1 : 'loopback';
    this.corsOrigin = env.CORS_ORIGIN || undefined;
    this.logLevel = env.LOG_LEVEL || (this.isProd ? 'info' : 'debug');

    this.sharedJwtSecret = env.JWT_SECRET || undefined;
    this.ownAdminJwtSecret = env.ADMIN_JWT_SECRET || undefined;
    this.ownAgentJwtSecret = env.AGENT_JWT_SECRET || undefined;
    this.humanVerificationOwnSecret = env.HUMAN_VERIFICATION_SECRET || undefined;
    this.humanVerificationTtlMs = Number(env.HUMAN_VERIFICATION_TTL_SECONDS ?? '600') * 1000;

    this.adminGoogleClientId = env.ADMIN_GOOGLE_CLIENT_ID || env.GOOGLE_CLIENT_ID || '';
    this.agentGoogleClientId = env.GOOGLE_CLIENT_ID || '';

    this.smtp = env.SMTP_HOST
      ? {
          host: env.SMTP_HOST,
          port: parseInt(env.SMTP_PORT || '587', 10),
          secure: boolEnv(env.SMTP_SECURE, false),
          user: env.SMTP_USER || undefined,
          pass: env.SMTP_PASS || '',
        }
      : null;
    this.sendgridApiKey = env.SENDGRID_API_KEY || undefined;
    this.mailFromEmail = env.SMTP_FROM_EMAIL || env.SENDGRID_FROM_EMAIL || undefined;
    this.mailFromName = env.SMTP_FROM_NAME || 'World Direct Link';
    this.applicationNotifyEmail = env.AGENT_APPLICATION_NOTIFY_EMAIL || env.APPLICATION_NOTIFY_EMAIL || undefined;

    this.adminBaseUrl = env.ADMIN_BASE_URL || undefined;
    this.portalBaseUrl = env.PORTAL_BASE_URL || undefined;
    this.agentPortalEnabled = env.AGENT_PORTAL_ENABLED === 'true';

    this.analyticsIngestKey = env.ANALYTICS_INGEST_KEY || undefined;
    this.analyticsIpSalt = env.ANALYTICS_IP_SALT || env.JWT_SECRET || 'wdlc-analytics';
    this.geoCountryHeader = env.GEO_COUNTRY_HEADER?.toLowerCase() || undefined;
    this.geoipDbPath = env.GEOIP_DB_PATH || undefined;

    this.signerMetadataDebug = env.SIGNER_METADATA_DEBUG === '1';
  }

  /** As configured; undefined when neither the admin secret nor the shared one is set. */
  get adminJwtSecretIfSet(): string | undefined {
    return this.ownAdminJwtSecret || this.sharedJwtSecret;
  }

  get adminJwtSecret(): string {
    const secret = this.adminJwtSecretIfSet;
    if (!secret) throw new Error('ADMIN_JWT_SECRET (or JWT_SECRET) env var is required');
    return secret;
  }

  get agentJwtSecret(): string {
    const secret = this.ownAgentJwtSecret || this.sharedJwtSecret;
    if (!secret) throw new Error('AGENT_JWT_SECRET (or JWT_SECRET) env var is required');
    return secret;
  }

  get humanVerificationSecret(): string {
    const secret =
      this.humanVerificationOwnSecret || this.ownAdminJwtSecret || this.ownAgentJwtSecret || this.sharedJwtSecret;
    if (!secret) throw new Error('HUMAN_VERIFICATION_SECRET or JWT secret must be configured');
    return secret;
  }

  get corsOrigins(): string[] {
    return (this.corsOrigin || 'http://localhost:3000').split(',');
  }

  get mailFrom(): { email: string; name: string } {
    return { email: this.mailFromEmail || COMPANY_INBOX, name: this.mailFromName };
  }

  get applicationNotifyTo(): string {
    return this.applicationNotifyEmail || COMPANY_INBOX;
  }

  get adminUrl(): string {
    return this.adminBaseUrl || 'http://localhost:3002';
  }

  get portalUrl(): string {
    return this.portalBaseUrl || 'http://localhost:3001';
  }
}
