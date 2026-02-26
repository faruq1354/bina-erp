import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MovementType } from '@prisma/client';

@Injectable()
export class ReceivingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: any) {
    return this.prisma.$transaction(async (tx) => {

      // 1️⃣ ساخت Receiving
      const receiving = await tx.truckReceiving.create({
        data,
      });

      // 2️⃣ چک اجباری بودن warehouse
      if (!receiving.warehouseId) {
        throw new BadRequestException('warehouseId is required for movement');
      }
      console.log('Movement code reached');

const mv = await tx.inventoryMovement.create({
  data: {
    warehouseId: receiving.warehouseId,
    type: MovementType.IN,
   tons: receiving.netTons,
    referenceType: 'TRUCK_RECEIVING',
    referenceId: receiving.id,
    memo: `Receiving ${receiving.id}`,
    movementDate: receiving.receivedAt,
    cementGrade: receiving.cementGrade,
    packaging: receiving.packaging,
  },
});

console.log('✅ Movement created:', mv.id);

      return receiving;
    });
  }
}