"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const env_validation_1 = require("../../config/env.validation");
const prisma_module_1 = require("../prisma/prisma.module");
const health_module_1 = require("../health/health.module");
const audit_module_1 = require("../audit/audit.module");
const inventory_module_1 = require("../inventory/inventory.module");
const throttler_1 = require("@nestjs/throttler");
const core_1 = require("@nestjs/core");
const throttler_2 = require("@nestjs/throttler");
const receivings_module_1 = require("../receivings/receivings.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            // Global config
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                validationSchema: env_validation_1.envValidationSchema,
            }),
            // Rate limiting (Enterprise-grade)
            throttler_1.ThrottlerModule.forRoot([
                {
                    ttl: 60_000, // 60 seconds
                    limit: 120, // 120 requests per minute per IP
                },
            ]),
            prisma_module_1.PrismaModule,
            audit_module_1.AuditModule,
            health_module_1.HealthModule,
            inventory_module_1.InventoryModule,
            receivings_module_1.ReceivingsModule,
        ],
        providers: [
            {
                provide: core_1.APP_GUARD,
                useClass: throttler_2.ThrottlerGuard,
            },
        ],
    })
], AppModule);
