import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  // Liveness: app is up (no DB check)
  @Get('live')
  live() {
    return {
      ok: true,
      live: true,
      service: 'QALB API',
      ts: new Date().toISOString(),
    };
  }

  // Readiness: app + DB are ready
  @Get('ready')
  async ready() {
    // DB ping (fast + safe)
    await this.prisma.$queryRaw`SELECT 1`;

    return {
      ok: true,
      ready: true,
      db: 'up',
      service: 'QALB API',
      ts: new Date().toISOString(),
    };
  }

  // Aggregate
  @Get()
  async health() {
    let dbUp = false;
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      dbUp = true;
    } catch {
      dbUp = false;
    }

    return {
      ok: true,
      live: true,
      ready: dbUp,
      db: dbUp ? 'up' : 'down',
      service: 'QALB API',
      ts: new Date().toISOString(),
    };
  }
}
