import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './modules/app/app.module';
import { ConfigService } from '@nestjs/config';
import { AuditInterceptor } from './modules/audit/audit.interceptor';
import { ValidationPipe } from '@nestjs/common';

import helmet from 'helmet';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });

  // ✅ All API routes will be under /api
  app.setGlobalPrefix('api');

  // ✅ Security headers (production baseline)
  app.use(helmet());

  // ✅ Global validation (sanitize + block unknown fields)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // ✅ Global audit interceptor (your existing logic)
  app.useGlobalInterceptors(new AuditInterceptor());

  // ✅ Swagger docs at /api/docs
  const swaggerConfig = new DocumentBuilder()
    .setTitle('QALB API')
    .setDescription('QALB ERP API Documentation')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const config = app.get(ConfigService);
  const port = Number(config.get('PORT') ?? 3001);

  await app.listen(port);

  // eslint-disable-next-line no-console
  console.log(`API listening on :${port}`);
}

bootstrap();
