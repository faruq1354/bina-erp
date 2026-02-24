import { Controller, Param, Post } from '@nestjs/common';
import { InventoryService } from './inventory.service';


@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Post('receivings/:id/stock')
  async stockFromReceiving(@Param('id') id: string) {
    return this.inventoryService.handleReceiving(id);
  }
}
