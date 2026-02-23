import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async checkDb() {
    const start = Date.now();

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      const latency = Date.now() - start;

      return {
        ok: true,
        latencyMs: latency,
      };
    } catch (err) {
      return {
        ok: false,
        error: 'DB unreachable',
      };
    }
  }

  async isReady() {
    const db = await this.checkDb();

    return {
      ok: db.ok,
      db,
    };
  }
}
