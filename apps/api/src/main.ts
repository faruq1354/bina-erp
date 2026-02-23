import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './modules/app/app.module';
import { ConfigService } from '@nestjs/config';
import { AuditInterceptor } from './modules/audit/audit.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });

  // ✅ All API routes will be under /api
  app.setGlobalPrefix('api');

  // ✅ Global audit interceptor (your existing logic)
  app.useGlobalInterceptors(new AuditInterceptor());

  const config = app.get(ConfigService);
  const port = Number(config.get('PORT') ?? 3001);

  await app.listen(port);

  // eslint-disable-next-line no-console
  console.log(`API listening on :${port}`);
}

bootstrap();
