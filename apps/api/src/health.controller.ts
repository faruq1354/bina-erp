import { Controller, Get } from '@nestjs/common';

@Controller()
export class HealthController {
  // This one will become /api/health because of globalPrefix('api')
  @Get('health')
  health() {
    return { ok: true, ts: new Date().toISOString(), route: '/api/health' };
  }
}
