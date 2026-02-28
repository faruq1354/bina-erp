import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWarehouseDto } from '../exchange/dto/create-warehouse.dto';

@Injectable()
export class WarehousesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(take?: string) {
    const t = Math.min(Number(take ?? 50), 200);

    return this.prisma.warehouse.findMany({
      orderBy: { createdAt: 'desc' },
      take: t,
    });
  }

  async create(dto: CreateWarehouseDto) {
    return this.prisma.warehouse.create({
      data: {
        code: dto.code.trim(),
        name: dto.name.trim(),
      },
    });
  }
}