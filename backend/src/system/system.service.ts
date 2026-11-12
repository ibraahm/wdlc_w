import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';

const isSet = (v?: string) => !!(v && v.trim());

// A read-only health/configuration report for the admin "System" panel. It NEVER
// returns secret values — secrets are reported only as a Set / Missing boolean.
// Non-secret operational config (env name, public URLs, notify email) is shown
// as-is so admins can verify deployment without server access.
@Injectable()
export class SystemService {
  constructor(private prisma: PrismaService, private config: AppConfig) {}

  async status() {
    const c = this.config;
    const dbOk = await this.prisma.isReachable();

    // The report calls SMTP configured only with credentials, although the
    // mailer itself uses SMTP whenever a host is set.
    const smtp = isSet(c.smtp?.host) && isSet(c.smtp?.user) && isSet(c.smtp?.pass);
    const sendgrid = isSet(c.sendgridApiKey);
    const emailProvider = smtp ? 'SMTP' : sendgrid ? 'SendGrid' : 'None';

    const adminSecret = isSet(c.adminJwtSecretIfSet);
    const hvSecret = isSet(c.humanVerificationOwnSecret);
    const googleAdmin = isSet(c.adminGoogleClientId);
    const signerDebug = c.signerMetadataDebug;
    const geoip = isSet(c.geoipDbPath);
    const ingestKey = isSet(c.analyticsIngestKey);

    type State = 'ok' | 'warn' | 'off' | 'info';
    const item = (label: string, state: State, value: string, hint?: string) => ({ label, state, value, hint });

    return {
      generatedAt: new Date().toISOString(),
      environment: c.nodeEnv,
      groups: [
        {
          title: 'Core',
          items: [
            item('Environment', c.isProd ? 'ok' : 'warn', c.nodeEnv),
            item('Database', dbOk ? 'ok' : 'off', dbOk ? 'Connected' : 'Unreachable'),
            item('Admin JWT secret', adminSecret ? 'ok' : 'off', adminSecret ? 'Set' : 'Missing'),
            item('Human-verification secret', hvSecret ? 'ok' : 'warn', hvSecret ? 'Set' : 'Using fallback', hvSecret ? undefined : 'Set HUMAN_VERIFICATION_SECRET for production.'),
          ],
        },
        {
          title: 'Email',
          items: [
            item('Provider', emailProvider === 'None' ? 'off' : 'ok', emailProvider, emailProvider === 'None' ? 'No SMTP or SendGrid configured — emails are logged to console only.' : undefined),
            item('From address', 'info', c.mailFromEmail || '—'),
          ],
        },
        {
          title: 'Integrations',
          items: [
            item('Google sign-in', googleAdmin ? 'ok' : 'off', googleAdmin ? 'Configured' : 'Off'),
          ],
        },
        {
          title: 'URLs & notifications',
          items: [
            item('Admin base URL', 'info', c.adminBaseUrl || '—'),
            item('CORS origins', 'info', c.corsOrigin || '—'),
            item('Application notify email', 'info', c.applicationNotifyEmail || '—'),
          ],
        },
        {
          title: 'Analytics & geo',
          items: [
            item('GeoIP database', geoip ? 'ok' : 'warn', geoip ? 'Configured' : 'CDN headers only'),
            item('Analytics ingest key', ingestKey ? 'ok' : 'warn', ingestKey ? 'Set' : 'Open'),
          ],
        },
        {
          title: 'Debug flags',
          items: [
            item('Signer metadata debug', signerDebug ? 'warn' : 'ok', signerDebug ? 'ON' : 'Off', signerDebug ? 'Verbose signer logging is on — turn off in production.' : undefined),
          ],
        },
      ],
    };
  }
}
