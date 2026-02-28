import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { ExchangeRatesService } from './exchange-rates.service';
import { CreateExchangeRateDto } from './dto/create-exchange-rate.dto';
import { ConvertQueryDto } from './dto/convert.dto';

@Controller('inventory/exchange-rates')
export class ExchangeRatesController {
  constructor(private readonly exchangeRatesService: ExchangeRatesService) {}

  @Get()
  list(@Query('take') take?: string) {
    return this.exchangeRatesService.list(take);
  }

  @Post()
  create(@Body() dto: CreateExchangeRateDto) {
    return this.exchangeRatesService.create(dto);
  }

  @Get('convert')
  convert(@Query() q: ConvertQueryDto) {
    return this.exchangeRatesService.convert(
      q.amount,
      q.from,
      q.to,
      q.at,
      q.policy,
    );
  }
}