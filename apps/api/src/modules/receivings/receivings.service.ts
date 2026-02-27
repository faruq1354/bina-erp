import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MovementType, Prisma } from '@prisma/client';

const REF_TYPE_TRUCK_RECEIVING = 'TRUCK_RECEIVING' as const;

@Injectable()
export class ReceivingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: any) {
    return this.prisma.$transaction(async (tx) => {
      // 0) normalize + validate
      const truckNo = data?.truckNo != null ? String(data.truckNo).trim().toUpperCase() : '';
      if (!truckNo) throw new BadRequestException('truckNo is required');

      if (!data?.receivedAt) throw new BadRequestException('receivedAt is required');
      const receivedAt = new Date(data.receivedAt);
      if (Number.isNaN(receivedAt.getTime())) throw new BadRequestException('receivedAt is invalid date');

      // hour bucket (same hour lock)
      const receivedHour = new Date(receivedAt);
      receivedHour.setMinutes(0, 0, 0);

      const warehouseId = data?.warehouseId != null ? String(data.warehouseId).trim() : '';
      if (!warehouseId) throw new BadRequestException('warehouseId is required');

      // Decimal-safe tons
      const tonsDec = new Prisma.Decimal(data?.tons ?? 0);
      if (tonsDec.lte(0)) throw new BadRequestException('tons must be a positive number');

      const deductionDec = new Prisma.Decimal(data?.deductionTons ?? 0);
      if (deductionDec.lt(0)) throw new BadRequestException('deductionTons must be a non-negative number');
      if (deductionDec.gt(tonsDec)) throw new BadRequestException('deductionTons must be <= tons');

      const netDec = tonsDec.minus(deductionDec);

      // پاکسازی payload (اجازه نمی‌دهیم فیلدهای سیستمی تزریق شوند)
      const {
        warehouseId: _w,
        receivedHour: _rh,
        netTons: _nt,
        truckNo: _tn,
        receivedAt: _ra,
        tons: _t,
        deductionTons: _d,
        id: _id,
        createdAt: _ca,
        updatedAt: _ua,
        deletedAt: _da,
        ...rest
      } = data ?? {};

      // ✅ 1) UPSERT (قله‌ای + بدون ریسک هم‌زمانی)
      // نیازمند @@unique([warehouseId, truckNo, receivedHour]) در schema.prisma
      const receiving = await tx.truckReceiving.upsert({
      where: {
  warehouseId_truckNo_receivedHour: {
    warehouseId,
    truckNo,
    receivedHour,
  },
},
        create: {
          ...rest,
          truckNo,
          receivedAt,
          receivedHour,
          tons: tonsDec,
          deductionTons: deductionDec,
          netTons: netDec,
          warehouse: { connect: { id: warehouseId } },
        },
        update: {
          ...rest,
          // اگر دوباره ثبت شد، همین رکورد آپدیت می‌شود (ولی هویت رکورد حفظ می‌شود)
          receivedAt,
          // receivedHour عملاً همان است
          tons: tonsDec,
          deductionTons: deductionDec,
          netTons: netDec,
          warehouseId, // سریع و واضح
        },
      });

      // ✅ 2) Movement را همیشه sync کن (نه فقط create)
      // اگر قبلاً ساخته شده باشد، آپدیت می‌کنیم تا netTons جدید اعمال شود
      const movement = await tx.inventoryMovement.findFirst({
        where: {
          referenceType: REF_TYPE_TRUCK_RECEIVING,
          referenceId: receiving.id,
          type: MovementType.IN,
        },
        select: { id: true },
      });

      if (movement) {
        await tx.inventoryMovement.update({
          where: { id: movement.id },
          data: {
            warehouseId,
            tons: receiving.netTons,
            movementDate: receiving.receivedAt,
            cementGrade: receiving.cementGrade,
            packaging: receiving.packaging,
            memo: `Receiving ${receiving.id}`,
          },
        });
      } else {
        await tx.inventoryMovement.create({
          data: {
            warehouseId,
            type: MovementType.IN,
            tons: receiving.netTons,
            referenceType: REF_TYPE_TRUCK_RECEIVING,
            referenceId: receiving.id,
            memo: `Receiving ${receiving.id}`,
            movementDate: receiving.receivedAt,
            cementGrade: receiving.cementGrade,
            packaging: receiving.packaging,
          },
        });
      }

      return receiving;
    });
  }
}