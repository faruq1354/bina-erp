import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, CurrencyCode } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { CreateExchangeRateDto } from './create-exchange-rate.dto';

@Injectable()
export class ExchangeRatesService {
  constructor(private readonly prisma: PrismaService) {}

  // ✅ استاندارد: floor به ساعت (UTC) برای قفل ساعتی
  private floorToHourUTC(d: Date): Date {
    const x = new Date(d);
    if (Number.isNaN(x.getTime())) {
      throw new BadRequestException('effectiveAt is invalid date');
    }
    x.setUTCMinutes(0, 0, 0);
    return x;
  }

  private ensureNumericString(x: string, fieldName: string) {
    const v = (x ?? '').trim();
    if (!v) throw new BadRequestException(`${fieldName} is required`);
    if (!/^\d+(\.\d+)?$/.test(v)) {
      throw new BadRequestException(`${fieldName} must be a numeric string like 1 or 1.2345`);
    }
    return v;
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
   * - در همان ساعت هر بار نرخ تغییر کند => UPDATE (idempotent)
   */
  async create(dto: CreateExchangeRateDto) {
    const eff = new Date(dto.effectiveAt);
    const effectiveHour = this.floorToHourUTC(eff);

    const source = dto.source?.trim() || null;
    const note = dto.note?.trim() || null;

    if ((dto.rate as any) === undefined || (dto.rate as any) === null) {
      throw new BadRequestException('rate is required');
    }

    const createData: Prisma.ExchangeRateCreateInput = {
      from: dto.from,
      to: dto.to,
      rate: dto.rate as any, // Prisma Decimal accepts numeric string
      effectiveAt: eff,
      effectiveHour,
      source,
      note,
    };

    return this.prisma.exchangeRate.upsert({
      where: {
        // ✅ اسم درست طبق type generation شما همین است
        from_to_effectiveHour: {
          from: dto.from,
          to: dto.to,
          effectiveHour,
        },
      },
      create: createData,
      update: {
        rate: dto.rate as any,
        // ✅ آپدیت timestamp دقیق داخل همان ساعت
        effectiveAt: eff,
        source,
        note,
      },
    });
  }

  /**
   * quote قله‌ای:
   * نرخِ همان ساعتِ زمان at را برگردان
   * (at -> effectiveHour) و از unique استفاده کن
   */
  async quote(from: string, to: string, at: string) {
    const time = new Date(at);
    const effectiveHour = this.floorToHourUTC(time);

    return this.prisma.exchangeRate.findUnique({
      where: {
        from_to_effectiveHour: {
          from: from as any,
          to: to as any,
          effectiveHour,
        },
      },
    });
  }

  /**
   * ✅ تبدیل ارز مرکزی برای کل سیستم (Single Source of Truth)
   * همه ماژول‌ها فقط باید از این تابع/endpoint استفاده کنند.
   *
   * - نرخ را از quote (ساعتی UTC) می‌گیرد
   * - amount را ضرب می‌کند
   * - خروجی را string می‌دهد (Decimal-safe)
   */
  async convert(amount: string, from: string, to: string, at?: string) {
    const amtStr = this.ensureNumericString(amount, 'amount');

    const fromCode = from as CurrencyCode;
    const toCode = to as CurrencyCode;

    const when = (at && at.trim()) ? at.trim() : new Date().toISOString();

    // اگر ارز یکسان بود، تبدیل لازم نیست
    if (fromCode === toCode) {
      const eh = this.floorToHourUTC(new Date(when)).toISOString();
      return {
        from: fromCode,
        to: toCode,
        at: when,
        effectiveHour: eh,
        rate: '1',
        amount: amtStr,
        result: amtStr,
        rateId: null,
      };
    }

    const rateRow = await this.quote(fromCode, toCode, when);
    if (!rateRow) {
      throw new BadRequestException(`No hourly exchange rate found for ${fromCode}->${toCode} at ${when}`);
    }

    const amt = new Prisma.Decimal(amtStr);
    const rate = new Prisma.Decimal(rateRow.rate as any);
    const result = amt.mul(rate);

    return {
      from: fromCode,
      to: toCode,
      at: when,
      effectiveAt: rateRow.effectiveAt,
      effectiveHour: rateRow.effectiveHour,
      rate: rateRow.rate,
      amount: amtStr,
      result: result.toString(),
      rateId: rateRow.id,
    };
  }
}