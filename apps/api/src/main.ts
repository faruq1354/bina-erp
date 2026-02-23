import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './modules/app/app.module';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { AuditInterceptor } from './modules/audit/audit.interceptor';

import helmet from 'helmet';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

import type { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

function parseCorsOrigins(v?: string): (string | RegExp)[] {
  // CORS_ORIGINS="https://a.com,https://b.com"
  // CORS_ORIGINS="*"
  if (!v || v.trim() === '') return [];
  if (v.trim() === '*') return ['*'];
  return v
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Railway / reverse proxy
  // باعث می‌شود ip واقعی بهتر تشخیص داده شود و secure cookies درست کار کنند
  app.set('trust proxy', 1);

  // ✅ All API routes under /api
  app.setGlobalPrefix('api');

  const config = app.get(ConfigService);

  // ----------------------------
  // ✅ CORS (Production-grade)
  // ----------------------------
  const origins = parseCorsOrigins(config.get<string>('CORS_ORIGINS'));

  // اگر لیست خالی بود، حداقل لوکال را اجازه بده (برای dev)
  const defaultDevOrigins = ['http://localhost:3000', 'http://127.0.0.1:3000'];

  app.enableCors({
    origin: (origin, cb) => {
      // requests بدون Origin (مثل curl/postman) را اجازه بده
      if (!origin) return cb(null, true);

      const list = origins.length ? origins : defaultDevOrigins;

      if (list.includes('*')) return cb(null, true);

      const ok = list.includes(origin);
      return cb(ok ? null : new Error('Not allowed by CORS'), ok);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
    credentials: true,
    maxAge: 86400,
  });

  // ----------------------------
  // ✅ Security Headers
  // ----------------------------
  app.use(
    helmet({
      // برای API معمولاً این تنظیم مناسب است (CSP را بعداً اگر نیاز داشتی اضافه می‌کنیم)
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }),
  );

  // ----------------------------
  // ✅ Request ID + Basic access log
  // ----------------------------
  app.use((req: Request, res: Response, next: NextFunction) => {
    const incoming = (req.headers['x-request-id'] as string | undefined)?.trim();
    const requestId = incoming && incoming.length < 128 ? incoming : randomUUID();

    // در هدر خروجی
    res.setHeader('X-Request-Id', requestId);

    // داخل req برای جاهای دیگر
    (req as any).requestId = requestId;

    const start = Date.now();
    res.on('finish', () => {
      const ms = Date.now() - start;
      // لاگ سبک و استاندارد (بعداً می‌تونیم JSON logger قوی‌تر کنیم)
      // eslint-disable-next-line no-console
      console.log(
        `[${new Date().toISOString()}] ${res.statusCode} ${req.method} ${req.originalUrl} ${ms}ms rid=${requestId}`,
      );
    });

    next();
  });

  // ----------------------------
  // ✅ Input validation + sanitization
  // ----------------------------
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // ----------------------------
  // ✅ Audit interceptor (مثل قبل)
  // ----------------------------
  app.useGlobalInterceptors(new AuditInterceptor());

  // ----------------------------
  // ✅ Swagger at /api/docs
  // ----------------------------
  const swaggerConfig = new DocumentBuilder()
    .setTitle('BINA API')
    .setDescription('BINA ERP API Documentation')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(config.get('PORT') ?? 3001);

  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`API listening on :${port}`);
}

bootstrap();
