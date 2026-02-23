import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './modules/app/app.module';
import { ConfigService } from '@nestjs/config';
import { AuditInterceptor } from './modules/audit/audit.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });

  // ✅ 1) Global prefix for all API routes
  app.setGlobalPrefix('api');

  // ✅ 2) Keep /health working even with global prefix:
  // We add a tiny raw handler at the root level (/health) BEFORE Nest routes.
  // This uses the underlying HTTP adapter (Express by default).
  const httpAdapter = app.getHttpAdapter();
  const instance = httpAdapter.getInstance();

  // Root health check for Railway (no prefix)
  instance.get('/health', (_req: any, res: any) => {
    res.json({ ok: true, ts: new Date().toISOString(), route: '/health' });
  });

  // Global audit interceptor (your existing logic)
  app.useGlobalInterceptors(new AuditInterceptor());

  const config = app.get(ConfigService);
  const port = Number(config.get('PORT') ?? 3001);

  await app.listen(port);

  // eslint-disable-next-line no-console
  console.log(`API listening on :${port}`);
}

bootstrap();
