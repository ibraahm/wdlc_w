import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import { Logger } from 'nestjs-pino';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AppConfig } from './config/app-config';
import { PrismaNotFoundFilter } from './common/prisma-not-found.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  const config = app.get(AppConfig);

  // Route Nest's logger through pino (structured, redacted).
  app.useLogger(app.get(Logger));

  // Behind a reverse proxy (nginx in prod, the Next web/admin route
  // handlers locally), trust X-Forwarded-* so req.ip / req.headers reflect the
  // real client — correct rate limiting, lockout, and audit/e-signature IPs.
  //   - production: trust 1 hop (the front proxy) by default
  //   - dev/staging: trust the loopback proxy, so the same-host Next routes can
  //     forward the real client IP/UA
  //   - override with TRUST_PROXY (a hop count, or an Express trust-proxy value
  //     like "loopback, 10.0.0.0/8") for multi-hop deployments.
  app.getHttpAdapter().getInstance().set('trust proxy', config.trustProxy);

  // Drain in-flight work and run onModuleDestroy (Prisma $disconnect) on SIGTERM/SIGINT.
  app.enableShutdownHooks();

  app.use(helmet());

  // A page's blocks arrive as one JSON body, which can pass Express's 100 kB
  // default; PAGE_CONTENT_MAX in cms/page-content.ts is the limit that counts.
  app.useBodyParser('json', { limit: '1mb' });

  // Unknown body properties are rejected, not just stripped.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new PrismaNotFoundFilter(app.get(HttpAdapterHost).httpAdapter));

  app.enableCors({
    origin: config.corsOrigins,
    credentials: true,
  });

  app.setGlobalPrefix('api');

  // Bind to loopback only - the API must never be reachable from the public
  // internet. The Next apps and nginx reach it on 127.0.0.1. Override with
  // BIND_HOST=0.0.0.0 only if you intentionally expose it (not recommended).
  const { port, bindHost: host } = config;
  await app.listen(port, host);
  app.get(Logger).log(`World Direct Link backend listening on http://${host}:${port}/api`);
}
void bootstrap();
