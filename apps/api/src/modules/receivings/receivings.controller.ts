import { Body, Controller, Post } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CementGrade, PackagingType, TruckState } from '@prisma/client';

@Controller('receivings')
export class ReceivingsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  async create(@Body() body: any) {
    // حداقل‌های لازم برای ساخت Receiving
    const {
      receivedAt,
      tons,
      deductionTons,
      cementGrade,
      packaging,
      warehouseId,
      borderPoint,
      truckNo,
      driverName,
      notes,
    } = body ?? {};

    const r = await this.prisma.truckReceiving.create({
      data: {
        receivedAt: receivedAt ? new Date(receivedAt) : new Date(),
        state: TruckState.RECEIVED,

        tons: tons,
        deductionTons: deductionTons ?? 0,
        netTons: 0, // service بعداً دقیق می‌کند (یا همینجا هم می‌توانیم محاسبه کنیم)

        cementGrade: cementGrade as CementGrade,
        packaging: packaging as PackagingType,

        warehouseId: warehouseId ?? null,
        borderPoint: borderPoint ?? null,
        truckNo: truckNo ?? null,
        driverName: driverName ?? null,
        notes: notes ?? null,
      },
    });

    return r;
  }
}
