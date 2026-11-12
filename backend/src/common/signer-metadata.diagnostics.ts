import { Injectable, Logger } from '@nestjs/common';
import type { Request } from 'express';
import { AppConfig } from '../config/app-config';

/**
 * Opt-in diagnostic (SIGNER_METADATA_DEBUG=1) showing which IP / user agent the
 * backend actually receives with a public signed submission. A loopback `ip`
 * with null `xff` / `xRealIp` means the front proxy (nginx) is not setting
 * X-Real-IP / X-Forwarded-For on that app's server block (see
 * deploy/DEPLOYMENT.md section 6). Logs metadata only, never form contents.
 */
@Injectable()
export class SignerMetadataDiagnostics {
  private readonly logger = new Logger('SignerMetadata');

  constructor(private config: AppConfig) {}

  log(source: string, req: Request): void {
    if (!this.config.signerMetadataDebug) return;
    this.logger.warn(
      `[signer-metadata] ${source}  ip=${req.ip}  ` +
        `xff=${JSON.stringify(req.headers['x-forwarded-for'] ?? null)}  ` +
        `xRealIp=${JSON.stringify(req.headers['x-real-ip'] ?? null)}  ` +
        `ua=${JSON.stringify(req.headers['user-agent'])}`,
    );
  }
}
