import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CementGrade, PackagingType, TruckState } from '@prisma/client';
import { ReceivingsService } from './receivings.service';

@Controller('receivings')
export class ReceivingsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly receivingsService: ReceivingsService,
  ) {}

  // GET /api/receivings?take=50
  @Get()
  async list(@Query('take') take?: string) {
    const t = Math.min(Number(take ?? 50), 200);
    return this.prisma.truckReceiving.findMany({
      orderBy: { receivedAt: 'desc' },
      take: t,
    });
  }

  // POST /api/receivings
  @Post()
  async create(@Body() body: any) {
    const receivedAtRaw = body?.receivedAt;
    const tonsRaw = body?.tons;
    const deductionTonsRaw = body?.deductionTons;

    const cementGradeRaw = body?.cementGrade;
    const packagingRaw = body?.packaging;

    const warehouseId = body?.warehouseId ?? null;
    const borderPoint = body?.borderPoint ?? null;
    const truckNo = body?.truckNo ?? null;
    const driverName = body?.driverName ?? null;
    const notes = body?.notes ?? null;

    // --- normalize numbers ---
    const tons = Number(tonsRaw ?? 0);
    const deductionTons = Number(deductionTonsRaw ?? 0);

    if (!Number.isFinite(tons) || tons <= 0) {
      return { success: false, error: 'tons must be a positive number' };
    }
    if (!Number.isFinite(deductionTons) || deductionTons < 0) {
      return { success: false, error: 'deductionTons must be >= 0' };
    }

    const netTons = Math.max(tons - deductionTons, 0);

    // --- normalize date ---
    const receivedAt = receivedAtRaw ? new Date(receivedAtRaw) : new Date();
    if (isNaN(receivedAt.getTime())) {
      return { success: false, error: 'receivedAt is invalid date' };
    }

    // --- enums ---
    const cementGrade = cementGradeRaw as CementGrade;
    const packaging = packagingRaw as PackagingType;

    try {
      const r = await this.receivingsService.create({
        receivedAt,
        state: TruckState.RECEIVED,
        tons,
        deductionTons,
        netTons,
        cementGrade,
        packaging,
        warehouseId,
        borderPoint,
        truckNo,
        driverName,
        notes,
      });

      return { success: true, data: r };
    } catch (e: any) {
      return { success: false, error: e?.message ?? 'create failed' };
    }
  }
}