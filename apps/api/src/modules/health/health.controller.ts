import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import type { Response } from 'express';
import { PrismaService } from '../../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  private async pingDb(timeoutMs = 1500) {
    const start = Date.now();
    try {
      await Promise.race([
        this.prisma.$queryRaw`SELECT 1`,
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('DB timeout')), timeoutMs),
        ),
      ]);
      return { ok: true, latencyMs: Date.now() - start };
    } catch (e: any) {
      return { ok: false, error: e?.message || 'DB unreachable' };
    }
  }

  // Liveness: app is running (no DB check)
  @Get('live')
  live() {
    return {
      ok: true,
      status: 'live',
      service: 'BINA API',
      ts: new Date().toISOString(),
    };
  }

  // Readiness: app + DB ready (Railway healthcheck should use this)
  @Get('ready')
  async ready(@Res() res: Response) {
    const db = await this.pingDb(1500);
    const ok = db.ok;

    const body = {
      ok,
      status: ok ? 'ready' : 'not_ready',
      db,
      service: 'BINA API',
      ts: new Date().toISOString(),
    };

    return res
      .status(ok ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE)
      .json(body);
  }

  // Aggregate: GET /health  -> same as /health/ready
  @Get()
  async health(@Res() res: Response) {
    return this.ready(res);
  }
}
