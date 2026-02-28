import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { WarehousesService } from './warehouses.service';
import { CreateWarehouseDto } from '../exchange/dto/create-warehouse.dto';

@Controller('inventory/warehouses')
export class WarehousesController {
  constructor(private readonly service: WarehousesService) {}

  @Get()
  async list(@Query('take') take?: string) {
    const data = await this.service.list(take);
    return { success: true, data };
  }

  @Post()
  async create(@Body() dto: CreateWarehouseDto) {
    const data = await this.service.create(dto);
    return { success: true, data };
  }
}