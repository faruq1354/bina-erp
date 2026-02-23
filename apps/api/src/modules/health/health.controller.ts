import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  ok() {
    return {
      ok: true,
      service: 'QALB API',
      route: '/api/health',
      ts: new Date().toISOString(),
    };
  }
}
