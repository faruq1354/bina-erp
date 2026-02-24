import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envValidationSchema } from '../../config/env.validation';
import { PrismaModule } from '../prisma/prisma.module';
import { HealthModule } from '../health/health.module';
import { AuditModule } from '../audit/audit.module';
import { InventoryModule } from '../inventory/inventory.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ReceivingsModule } from '../receivings/receivings.module';
@Module({
  imports: [
    // Global config
   ConfigModule.forRoot({
  isGlobal: true,
  validationSchema: envValidationSchema,
}),
    // Rate limiting (Enterprise-grade)
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,   // 60 seconds
        limit: 120,    // 120 requests per minute per IP
      },
    ]),

    PrismaModule,
    AuditModule,
    HealthModule,
    InventoryModule,
    ReceivingsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
