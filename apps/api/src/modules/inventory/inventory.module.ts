import { Module } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { InventoryController } from './inventory.controller';
import { PrismaModule } from '../prisma/prisma.module';

import { WarehousesController } from './warehouses.controller';
import { WarehousesService } from './warehouses.service';

import { ExchangeRatesController } from './exchange-rates.controller';
import { ExchangeRatesService } from './exchange-rates.service';

@Module({
  imports: [PrismaModule],
  controllers: [
    InventoryController,
    WarehousesController,
    ExchangeRatesController,
  ],
  providers: [
    InventoryService,
    WarehousesService,
    ExchangeRatesService,
  ],
  exports: [InventoryService],
})
export class InventoryModule {}