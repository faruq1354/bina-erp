import { Injectable, BadRequestException } from '@nestjs/common';
import { Prisma, CementGrade, PackagingType, TruckState } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReceivingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: any) {
    // 1) validation پایه
    if (!dto?.receivedAt) throw new BadRequestException('receivedAt is required');
    if (dto?.tons === undefined || dto?.tons === null) throw new BadRequestException('tons is required');
    if (!dto?.cementGrade) throw new BadRequestException('cementGrade is required');
    if (!dto?.packaging) throw new BadRequestException('packaging is required');

    // 2) Decimal-safe math
    const tons = new Prisma.Decimal(dto.tons);
    const deduction = new Prisma.Decimal(dto.deductionTons ?? 0);
    const netTons = tons.minus(deduction);

    // 3) timestamps (چون DB شما NOT NULL گیر می‌دهد)
    const now = new Date();

    // 4) فقط فیلدهای مجاز را به Prisma بده (قله‌ای و تمیز)
    const data: Prisma.TruckReceivingCreateInput = {
      truckNo: dto.truckNo ?? null,
      driverName: dto.driverName ?? null,
      borderPoint: dto.borderPoint ?? null,

      receivedAt: new Date(dto.receivedAt),
      state: (dto.state ?? 'RECEIVED') as TruckState,

      tons,
      deductionTons: deduction,
      netTons,

      cementGrade: dto.cementGrade as CementGrade,
      packaging: dto.packaging as PackagingType,

      freightPerTruck: dto.freightPerTruck != null ? new Prisma.Decimal(dto.freightPerTruck) : null,
      customsTotal: dto.customsTotal != null ? new Prisma.Decimal(dto.customsTotal) : null,
      clearingFeeTotal: dto.clearingFeeTotal != null ? new Prisma.Decimal(dto.clearingFeeTotal) : null,

      notes: dto.notes ?? null,

      // روابط (اگر فرستادی)
      warehouse: dto.warehouseId ? { connect: { id: String(dto.warehouseId) } } : undefined,
      contractLine: dto.contractLineId ? { connect: { id: String(dto.contractLineId) } } : undefined,

      // اگر DB ستون‌ها را NOT NULL گذاشته
      createdAt: now,
      updatedAt: now,
    };

    return this.prisma.truckReceiving.create({ data });
  }
}