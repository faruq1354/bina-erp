import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma, MovementType, SourceType, TransportMode } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * From TruckReceiving:
   * 1) ensure netTons
   * 2) create InventoryBatch
   * 3) create InventoryMovement (IN)
   * 4) upsert Inventory aggregate (onHandTons) by (warehouseId + productName)
   */
  async handleReceiving(receivingId: string) {
    if (!receivingId) throw new BadRequestException('receivingId is required');

    return this.prisma.$transaction(async (tx) => {
      const r = await tx.truckReceiving.findUnique({
        where: { id: receivingId },
      });

      if (!r) throw new NotFoundException('TruckReceiving not found');

      if (!r.warehouseId) {
        throw new BadRequestException('TruckReceiving.warehouseId is required to stock inventory');
      }

      // --- compute net tons (tons - deductionTons)
      const tons = new Prisma.Decimal(r.tons);
      const deduction = new Prisma.Decimal(r.deductionTons ?? 0);
      const computedNet = tons.minus(deduction);

      if (computedNet.lte(0)) {
        throw new BadRequestException('Computed netTons must be > 0 (tons - deductionTons)');
      }

      // اگر netTons داخل رکورد غلط/خالی است، اصلاحش کن
      // (schema شما netTons required است، ولی ما مطمئن می‌شیم درست باشد)
      if (new Prisma.Decimal(r.netTons).neq(computedNet)) {
        await tx.truckReceiving.update({
          where: { id: r.id },
          data: { netTons: computedNet },
        });
      }

      // --- derive productName for aggregate Inventory
      // چون Inventory شما cementGrade/packaging ندارد و productName دارد
      const productName = `CEMENT_${r.cementGrade}_${r.packaging}`;

      // --- per-ton costs from totals (optional)
      // customsTotal -> customsPerTon
      const customsPerTon =
        r.customsTotal ? new Prisma.Decimal(r.customsTotal).div(computedNet) : null;

      // clearingFeeTotal را به agentFeePerTon نگاشت می‌کنیم (فعلاً بهترین تطبیق)
      const agentFeePerTon =
        r.clearingFeeTotal ? new Prisma.Decimal(r.clearingFeeTotal).div(computedNet) : null;

      const enableAgentFee = !!agentFeePerTon && agentFeePerTon.gt(0);

      // --- create batch
      const batch = await tx.inventoryBatch.create({
        data: {
          warehouseId: r.warehouseId,

          arrivalDate: r.receivedAt,
          sourceType: SourceType.BORDER,              // فعلاً
          sourceName: r.borderPoint ?? 'UNKNOWN',     // مثال: ARAR
          transportMode: TransportMode.LAND,          // فعلاً

          cementGrade: r.cementGrade,
          packaging: r.packaging,

          initialTons: computedNet,
          remainingTons: computedNet,

          // هزینه‌ها (در schema شما)
          // currency پیش‌فرض IQD است، اگر خواستی بعداً از قرارداد/فاکتور snap می‌کنیم
          customsPerTon,
          agentFeePerTon,
          enableAgentFee,

          notes: r.notes ? `FROM TRUCK_RECEIVING: ${r.id} | ${r.notes}` : `FROM TRUCK_RECEIVING: ${r.id}`,
        },
      });

      // --- movement IN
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

      // --- aggregate inventory upsert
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
        warehouseId: r.warehouseId,
        productName,
        netTons: computedNet.toString(),
        batchId: batch.id,
        movementId: movement.id,
      };
    });
  }
}
