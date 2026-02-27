import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateExchangeRateDto } from './dto/create-exchange-rate.dto';




@Injectable()
export class ExchangeRatesService {
  constructor(private readonly prisma: PrismaService) {}

  // کمک‌کننده: صفر کردن دقیقه/ثانیه برای قفل ساعتی
  private floorToHourUTC(d: Date): Date {
    const x = new Date(d);
    x.setUTCMinutes(0, 0, 0);
    return x;
  }

  async list(take?: string) {
    const t = Math.min(Number(take ?? 50), 200);

    return this.prisma.exchangeRate.findMany({
      where: { deletedAt: null },
      orderBy: { effectiveAt: 'desc' },
      take: t,
    });
  }

  /**
   * استاندارد ساعتی:
   * - effectiveHour = floor(effectiveAt) به ساعت (UTC)
   * - upsert بر اساس unique(from,to,effectiveHour)
   * - داخل همان ساعت هر بار نرخ عوض شود => UPDATE می‌شود (idempotent)
   */
  async create(dto: CreateExchangeRateDto) {
    const eff = new Date(dto.effectiveAt);
    const effectiveHour = this.floorToHourUTC(eff);

    const source = dto.source?.trim() || null;
    const note = dto.note?.trim() || null;

    // داده ساخت رکورد
    const createData = {
      from: dto.from,
      to: dto.to,
      rate: dto.rate,
      effectiveAt: eff,
      effectiveHour,
      source,
      note,
    };

    // ✅ upsert بر اساس Unique ساعتی
    // توجه: اگر TypeScript روی from_to_effectiveHour قرمز شد،
    // یعنی Prisma اسم دیگری برای این Unique ساخته است.
    // همان خطا را بفرست تا دقیقاً اسم درست را جایگزین کنم.
 return this.prisma.exchangeRate.upsert({
  where: {
    from_to_effectiveHour: {
      from: dto.from,
      to: dto.to,
      effectiveHour: effectiveHour, // مهم: کلید باید اسمش effectiveHour باشد
    },
  },
  create: createData,
  update: {
    rate: dto.rate,
    effectiveAt: eff,
    source,
    note,
  },
});
  }

  /**
   * گرفتن نرخ در زمان خاص:
   * آخرین رکوردی که effectiveAt <= زمان موردنظر باشد
   */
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