"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const core_1 = require("@nestjs/core");
const app_module_1 = require("./modules/app/app.module");
const config_1 = require("@nestjs/config");
const common_1 = require("@nestjs/common");
const audit_interceptor_1 = require("./modules/audit/audit.interceptor");
const helmet_1 = __importDefault(require("helmet"));
const swagger_1 = require("@nestjs/swagger");
const crypto_1 = require("crypto");
function parseCorsOrigins(v) {
    if (!v || !v.trim())
        return [];
    if (v.trim() === '*')
        return ['*'];
    return v.split(',').map(x => x.trim()).filter(Boolean);
}
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    // ✅ Graceful shutdown hooks (Nest lifecycle)
    app.enableShutdownHooks();
    const expressApp = app.getHttpAdapter().getInstance();
    expressApp.set('trust proxy', 1);
    // all routes -> /api/*
    app.setGlobalPrefix('api');
    const config = app.get(config_1.ConfigService);
    // ✅ CORS (locked by env)
    const origins = parseCorsOrigins(config.get('CORS_ORIGINS'));
    const devDefaults = ['http://localhost:3000', 'http://127.0.0.1:3000'];
    app.enableCors({
        origin: (origin, cb) => {
            if (!origin)
                return cb(null, true); // curl/postman
            const list = origins.length ? origins : devDefaults;
            if (list.includes('*'))
                return cb(null, true);
            const ok = list.includes(origin);
            return cb(ok ? null : new Error('Not allowed by CORS'), ok);
        },
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
        exposedHeaders: ['X-Request-Id'],
        credentials: true,
        maxAge: 86400,
    });
    // ✅ Security headers
    app.use((0, helmet_1.default)({
        contentSecurityPolicy: false,
        crossOriginEmbedderPolicy: false,
    }));
    // ✅ RequestId + minimal access log
    app.use((req, res, next) => {
        const incoming = req.headers['x-request-id']?.trim();
        const rid = incoming && incoming.length < 128 ? incoming : (0, crypto_1.randomUUID)();
        req.requestId = rid;
        res.setHeader('X-Request-Id', rid);
        const start = Date.now();
        res.on('finish', () => {
            const ms = Date.now() - start;
            console.log(`[${new Date().toISOString()}] ${res.statusCode} ${req.method} ${req.originalUrl} ${ms}ms rid=${rid}`);
        });
        next();
    });
    // ✅ Validation (strict)
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
    }));
    // ✅ Audit
    app.useGlobalInterceptors(new audit_interceptor_1.AuditInterceptor());
    // ✅ Swagger
    const swaggerConfig = new swagger_1.DocumentBuilder()
        .setTitle('BINA API')
        .setDescription('BINA ERP API Documentation')
        .setVersion('1.0.0')
        .addBearerAuth()
        .build();
    const document = swagger_1.SwaggerModule.createDocument(app, swaggerConfig);
    swagger_1.SwaggerModule.setup('api/docs', app, document);
    const port = Number(process.env.PORT) || 3000;
    // ✅ Start server
    const server = await app.listen(port);
    // ✅ Production-friendly HTTP timeouts
    // keepAliveTimeout must be < headersTimeout
    server.keepAliveTimeout = 65_000; // 65s
    server.headersTimeout = 70_000; // 70s
    console.log(`API listening on :${port}`);
    // ✅ Extra safety: handle signals explicitly
    const shutdown = async (signal) => {
        try {
            console.log(`\n[shutdown] ${signal} received -> closing app...`);
            await app.close(); // triggers Nest lifecycle hooks
            console.log('[shutdown] app closed gracefully');
            process.exit(0);
        }
        catch (e) {
            console.error('[shutdown] error while closing app', e);
            process.exit(1);
        }
    };
    process.on('SIGTERM', () => void shutdown('SIGTERM'));
    process.on('SIGINT', () => void shutdown('SIGINT'));
}
bootstrap();
