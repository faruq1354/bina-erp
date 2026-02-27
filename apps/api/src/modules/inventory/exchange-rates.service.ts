import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateExchangeRateDto } from './dto/create-exchange-rate.dto';

@Injectable()
export class ExchangeRatesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(take?: string) {
    const t = Math.min(Number(take ?? 50), 200);

    return this.prisma.exchangeRate.findMany({
      where: { deletedAt: null },
      orderBy: { effectiveAt: 'desc' },
      take: t,
    });
  }

  async create(dto: CreateExchangeRateDto) {
    const eff = new Date(dto.effectiveAt);

    const existing = await this.prisma.exchangeRate.findFirst({
      where: {
        deletedAt: null,
        from: dto.from,
        to: dto.to,
        effectiveAt: eff,
      },
    });

    if (existing) {
      return this.prisma.exchangeRate.update({
        where: { id: existing.id },
        data: {
          rate: dto.rate,
          source: dto.source?.trim() || null,
          note: dto.note?.trim() || null,
        },
      });
    }

    return this.prisma.exchangeRate.create({
      data: {
        from: dto.from,
        to: dto.to,
        rate: dto.rate,
        effectiveAt: eff,
        source: dto.source?.trim() || null,
        note: dto.note?.trim() || null,
      },
    });
  }

  async quote(from: string, to: string, at: string) {
    const time = new Date(at);

    return this.prisma.exchangeRate.findFirst({
      where: {
        deletedAt: null,
        from: from as any,
        to: to as any,
        effectiveAt: { lte: time },
      },
      orderBy: { effectiveAt: 'desc' },
    });
  }
}