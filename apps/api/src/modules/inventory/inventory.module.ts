// INVENTORY_MODULE_MARK_123

import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';

import { InventoryService } from './inventory.service';
import { InventoryController } from './inventory.controller';

import { WarehousesController } from './warehouses.controller';
import { WarehousesService } from './warehouses.service';

@Module({
  imports: [PrismaModule],
  controllers: [InventoryController, WarehousesController],
  providers: [InventoryService, WarehousesService],
  exports: [InventoryService],
})
export class InventoryModule {}