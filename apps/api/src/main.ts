import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './modules/app/app.module';
import { ConfigService } from '@nestjs/config';
import { AuditInterceptor } from './modules/audit/audit.interceptor';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });

  // ✅ All routes under /api
  app.setGlobalPrefix('api');

  // ✅ Global validation (production baseline)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // ✅ Global audit interceptor
  app.useGlobalInterceptors(new AuditInterceptor());

  const config = app.get(ConfigService);
  const port = Number(config.get('PORT') ?? 3001);

  await app.listen(port);

  console.log(`API listening on :${port}`);
}

bootstrap();
