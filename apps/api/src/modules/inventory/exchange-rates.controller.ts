import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ExchangeRatesService } from './exchange-rates.service';
import { CreateExchangeRateDto } from './dto/create-exchange-rate.dto';

@Controller('inventory/exchange-rates')
export class ExchangeRatesController {
  constructor(private readonly service: ExchangeRatesService) {}

  @Get()
  async list(@Query('take') take?: string) {
    const data = await this.service.list(take);
    return { success: true, data };
  }

  @Post()
  async create(@Body() dto: CreateExchangeRateDto) {
    const data = await this.service.create(dto);
    return { success: true, data };
  }
}