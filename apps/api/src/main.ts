import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './modules/app/app.module';
import { ConfigService } from '@nestjs/config';
import { AuditInterceptor } from './modules/audit/audit.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });

  const config = app.get(ConfigService);
  const port = Number(config.get('PORT') ?? 3001);

  // Global audit interceptor (writes full old/new for mutations where implemented)
  app.useGlobalInterceptors(new AuditInterceptor());

  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`API listening on :${port}`);
}
bootstrap();
