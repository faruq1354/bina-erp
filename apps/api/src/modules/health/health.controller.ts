import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async ok() {
    // DB ping
    await this.prisma.$queryRaw`SELECT 1`;

    return {
      ok: true,
      db: 'up',
      service: 'QALB API',
      route: '/api/health',
      ts: new Date().toISOString(),
    };
  }
}
