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

function parseCorsOrigins(v?: string): string[] {
  if (!v || !v.trim()) return [];
  if (v.trim() === '*') return ['*'];
  return v.split(',').map(x => x.trim()).filter(Boolean);
}

function safeHeaderString(v: unknown, max = 256): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  if (!s) return null;
  return s.length > max ? s.slice(0, max) : s;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // ✅ Graceful shutdown hooks (Nest lifecycle)
  app.enableShutdownHooks();

  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set('trust proxy', 1);

  // all routes -> /api/*
  app.setGlobalPrefix('api');

  const config = app.get(ConfigService);

  // ✅ CORS (locked by env)
  const origins = parseCorsOrigins(config.get<string>('CORS_ORIGINS'));
  const devDefaults = ['http://localhost:3000', 'http://127.0.0.1:3000'];

  app.enableCors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true); // curl/postman
      const list = origins.length ? origins : devDefaults;
      if (list.includes('*')) return cb(null, true);
      const ok = list.includes(origin);
      return cb(ok ? null : new Error('Not allowed by CORS'), ok);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    // ✅ قله‌ای: هدرهای actor هم مجاز شوند
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Request-Id',
      'X-User-Id',
      'X-User-Email',
    ],
    exposedHeaders: ['X-Request-Id'],
    credentials: true,
    maxAge: 86400,
  });

  // ✅ Security headers
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    }),
  );

  // ✅ RequestId + Actor + minimal access log
  app.use((req: Request, res: Response, next: NextFunction) => {
    // requestId
    const incomingRid = safeHeaderString(req.headers['x-request-id'], 128);
    const rid = incomingRid ?? randomUUID();
    (req as any).requestId = rid;
    res.setHeader('X-Request-Id', rid);

    // ✅ actor (قله‌ای: هم ID هم Email)
    const actorId = safeHeaderString(req.headers['x-user-id'], 128) ?? 'anonymous';
    const actorEmail = safeHeaderString(req.headers['x-user-email'], 256);
    (req as any).actorId = actorId;
    (req as any).actorEmail = actorEmail;

    const start = Date.now();
    res.on('finish', () => {
      const ms = Date.now() - start;
      console.log(
        `[${new Date().toISOString()}] ${res.statusCode} ${req.method} ${req.originalUrl} ${ms}ms rid=${rid} actor=${actorId}`,
      );
    });

    next();
  });

  // ✅ Validation (strict)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // ✅ Audit
  app.useGlobalInterceptors(new AuditInterceptor());

  // ✅ Swagger
  const swaggerConfig = new DocumentBuilder()
    .setTitle('BINA API')
    .setDescription('BINA ERP API Documentation')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(process.env.PORT) || 3000;

  // ✅ Start server
  const server = await app.listen(port);

  // ✅ Production-friendly HTTP timeouts
  // keepAliveTimeout must be < headersTimeout
  server.keepAliveTimeout = 65_000; // 65s
  server.headersTimeout = 70_000; // 70s

  console.log(`API listening on :${port}`);

  // ✅ Extra safety: handle signals explicitly
  const shutdown = async (signal: string) => {
    try {
      console.log(`\n[shutdown] ${signal} received -> closing app...`);
      await app.close(); // triggers Nest lifecycle hooks
      console.log('[shutdown] app closed gracefully');
      process.exit(0);
    } catch (e) {
      console.error('[shutdown] error while closing app', e);
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

bootstrap();