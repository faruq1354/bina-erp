import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma, MovementType, SourceType, TransportMode } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async handleReceiving(receivingId: string) {
    if (!receivingId) throw new BadRequestException('receivingId is required');

    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const r = await tx.truckReceiving.findUnique({
        where: { id: receivingId },
      });

      if (!r) throw new NotFoundException('TruckReceiving not found');
      if (!r.warehouseId) throw new BadRequestException('TruckReceiving.warehouseId is required');

      const tons = new Prisma.Decimal(r.tons);
      const deduction = new Prisma.Decimal(r.deductionTons ?? 0);
      const computedNet = tons.minus(deduction);

      if (computedNet.lte(0)) {
        throw new BadRequestException('Computed netTons must be > 0 (tons - deductionTons)');
      }

      // sync netTons in DB if mismatch
      if (new Prisma.Decimal(r.netTons).toString() !== computedNet.toString()) {
        await tx.truckReceiving.update({
          where: { id: r.id },
          data: { netTons: computedNet },
        });
      }

      // aggregate inventory uses productName (your schema)
      const productName = `CEMENT_${r.cementGrade}_${r.packaging}`;

      // per-ton costs (optional)
      const customsPerTon =
        r.customsTotal ? new Prisma.Decimal(r.customsTotal).div(computedNet) : null;

      // map clearingFeeTotal -> agentFeePerTon (best fit for now)
      const agentFeePerTon =
        r.clearingFeeTotal ? new Prisma.Decimal(r.clearingFeeTotal).div(computedNet) : null;

      const enableAgentFee = !!agentFeePerTon && agentFeePerTon.gt(0);

      const batch = await tx.inventoryBatch.create({
        data: {
          warehouseId: r.warehouseId,

          arrivalDate: r.receivedAt,
          sourceType: SourceType.BORDER,
          sourceName: r.borderPoint ?? 'UNKNOWN',
          transportMode: TransportMode.LAND,

          cementGrade: r.cementGrade,
          packaging: r.packaging,

          initialTons: computedNet,
          remainingTons: computedNet,

          customsPerTon,
          agentFeePerTon,
          enableAgentFee,

          notes: r.notes
            ? `FROM TRUCK_RECEIVING: ${r.id} | ${r.notes}`
            : `FROM TRUCK_RECEIVING: ${r.id}`,
        },
      });

      const movement = await tx.inventoryMovement.create({
        data: {
          type: MovementType.IN,
          warehouseId: r.warehouseId,
          batchId: batch.id,

          cementGrade: r.cementGrade,
          packaging: r.packaging,

          tons: computedNet,

          referenceType: 'TRUCK_RECEIVING',
          referenceId: r.id,
          memo: 'IN from TruckReceiving',
        },
      });

      await tx.inventory.upsert({
        where: {
          warehouseId_productName: {
            warehouseId: r.warehouseId,
            productName,
          },
        },
        create: {
          warehouseId: r.warehouseId,
          productName,
          onHandTons: computedNet,
        },
        update: {
          onHandTons: { increment: computedNet },
        },
      });

      return {
        ok: true,
        receivingId: r.id,
        batchId: batch.id,
        movementId: movement.id,
        productName,
        netTons: computedNet.toString(),
      };
    });
  }
}
