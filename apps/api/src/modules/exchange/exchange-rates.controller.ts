import { Body, Controller, Get, Post, Query, BadRequestException } from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';

import { ExchangeRatesService } from './exchange-rates.service';
import { CreateExchangeRateDto } from './create-exchange-rate.dto';

@ApiTags('Inventory / Exchange Rates')
@Controller('inventory/exchange-rates')
export class ExchangeRatesController {
  constructor(private readonly service: ExchangeRatesService) {}

  @Get()
  @ApiQuery({ name: 'take', required: false, description: 'Max items (default 50, max 200)', example: 5 })
  list(@Query('take') take?: string) {
    return this.service.list(take);
  }

  @Post()
  create(@Body() dto: CreateExchangeRateDto) {
    return this.service.create(dto);
  }

  // ✅ تبدیل ارز مرکزی (برای کل سیستم)
  // مثال:
  // GET /api/inventory/exchange-rates/convert?amount=100&from=USD&to=IQD&at=2026-02-28T10:15:00.000Z
  @Get('convert')
  @ApiQuery({ name: 'amount', required: true, example: '100', description: 'Amount as numeric string' })
  @ApiQuery({ name: 'from', required: true, example: 'USD' })
  @ApiQuery({ name: 'to', required: true, example: 'IQD' })
  @ApiQuery({
    name: 'at',
    required: false,
    example: '2026-02-28T10:15:00.000Z',
    description: 'ISO date-time. If omitted, uses now (UTC).',
  })
  async convert(
    @Query('amount') amount?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('at') at?: string,
  ) {
    if (!amount || !from || !to) {
      throw new BadRequestException('amount, from, to are required');
    }
    return this.service.convert(amount, from, to, at);
  }
}