import { Body, Controller, Get, Post, Query } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateReceivingDto } from "./dto/create-receiving.dto";

@Controller("receivings")
export class ReceivingsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Query("take") take?: string) {
    const t = Math.min(Number(take ?? 50), 200);
    return this.prisma.truckReceiving.findMany({
      orderBy: { receivedAt: "desc" },
      take: t,
    });
  }

  @Post()
  async create(@Body() dto: CreateReceivingDto) {
    const tons = Number(dto.tons);
    const deduction = Number(dto.deductionTons ?? 0);
    const netTons = tons - deduction;

    if (netTons <= 0) {
      // اینجا ساده نگه می‌داریم؛ بعداً Exception حرفه‌ای‌تر می‌کنیم
      throw new Error("netTons must be > 0 (tons - deductionTons)");
    }

    return this.prisma.truckReceiving.create({
      data: {
        receivedAt: new Date(dto.receivedAt),
        tons,
        deductionTons: deduction,
        netTons,

        cementGrade: dto.cementGrade,
        packaging: dto.packaging,

        warehouseId: dto.warehouseId ?? null,
        borderPoint: dto.borderPoint ?? null,
        truckNo: dto.truckNo ?? null,
        driverName: dto.driverName ?? null,
        state: dto.state ?? undefined,
        notes: dto.notes ?? null,
      },
    });
  }
}