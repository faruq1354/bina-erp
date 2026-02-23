import { Controller, Get } from '@nestjs/common';

@Controller()
export class HealthController {
  @Get()
  root() {
    return {
      status: 'ok',
      service: 'QALB API',
      message: 'API is running 🚀',
    };
  }

  @Get('health')
  health() {
    return {
      status: 'healthy',
      timestamp: new Date(),
    };
  }
}
