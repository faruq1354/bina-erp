import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, CurrencyCode } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { CreateExchangeRateDto } from './create-exchange-rate.dto';
import { ExchangePolicy } from './dto/exchange-policy.dto';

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

  private parsePolicy(policy?: string): ExchangePolicy {
    const p = (policy ?? '').trim().toLowerCase();
    if (!p) return ExchangePolicy.STRICT;
    if (p === ExchangePolicy.STRICT) return ExchangePolicy.STRICT;
    if (p === ExchangePolicy.LATEST) return ExchangePolicy.LATEST;
    throw new BadRequestException(`policy must be one of: ${ExchangePolicy.STRICT}, ${ExchangePolicy.LATEST}`);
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
   * ✅ Policy engine:
   * STRICT  => فقط نرخ همان ساعت (UTC) قبول است
   * LATEST  => اگر همان ساعت نبود، آخرین نرخ <= همان ساعت را برگردان
   */
  private async getRateByPolicy(from: CurrencyCode, to: CurrencyCode, whenISO: string, policy: ExchangePolicy) {
    const time = new Date(whenISO);
    const effectiveHour = this.floorToHourUTC(time);

    // 1) تلاش برای نرخ دقیق همان ساعت
    const exact = await this.prisma.exchangeRate.findUnique({
      where: {
        from_to_effectiveHour: { from, to, effectiveHour },
      },
    });
    if (exact) return exact;

    // 2) STRICT => فقط همان ساعت
    if (policy === ExchangePolicy.STRICT) return null;

    // 3) LATEST => آخرین نرخ قبل/برابر
    const latest = await this.prisma.exchangeRate.findFirst({
      where: {
        deletedAt: null,
        from,
        to,
        effectiveHour: { lte: effectiveHour },
      },
      orderBy: { effectiveHour: 'desc' },
    });

    return latest;
  }

  /**
   * ✅ تبدیل ارز مرکزی برای کل سیستم (Single Source of Truth)
   * همه ماژول‌ها فقط باید از این تابع/endpoint استفاده کنند.
   *
   * - نرخ را از quote ساعتی UTC می‌گیرد
   * - policy:
   *     strict => فقط همان ساعت
   *     latest => fallback به آخرین نرخ <= همان ساعت
   * - amount را ضرب می‌کند
   * - خروجی را string می‌دهد (Decimal-safe)
   */
  async convert(amount: string, from: string, to: string, at?: string, policy?: string) {
    const amtStr = this.ensureNumericString(amount, 'amount');

    const fromCode = from as CurrencyCode;
    const toCode = to as CurrencyCode;

    const when = (at && at.trim()) ? at.trim() : new Date().toISOString();
    const pol = this.parsePolicy(policy);
    const requestedHour = this.floorToHourUTC(new Date(when));
    // اگر ارز یکسان بود، تبدیل لازم نیست
    if (fromCode === toCode) {
      const eh = this.floorToHourUTC(new Date(when)).toISOString();
      return {
        from: fromCode,
        to: toCode,
        at: when,
        effectiveHour: eh,
        policy: pol,
        rate: '1',
        amount: amtStr,
        result: amtStr,
        rateId: null,
      };
    }

 const rateRow = await this.getRateByPolicy(fromCode, toCode, when, pol);

if (!rateRow) {
  throw new NotFoundException(
    `No exchange rate found for ${fromCode}->${toCode} at ${when} (requestedHour=${requestedHour.toISOString()}, policy=${pol})`,
  );
}
const rr = rateRow;
if (!rr.effectiveHour) {
  throw new NotFoundException(
    `Exchange rate row is missing effectiveHour (rateId=${rr.id})`,
  );
}
// ✅ از اینجا به بعد rateRow قطعی است


const usedPolicyOutcome =
  rr.effectiveHour.getTime() === requestedHour.getTime()
    ? 'exact'
    : 'fallback_latest';
const amt = new Prisma.Decimal(amtStr);
const rate = new Prisma.Decimal(rr.rate as any);
const result = amt.mul(rate);

return {
  from: fromCode,
  to: toCode,
  at: when,
  requestedEffectiveHour: requestedHour,
  effectiveAt: rr.effectiveAt,
  effectiveHour: rr.effectiveHour,
  policy: pol,
  usedPolicyOutcome,
  rate: rr.rate,
  amount: amtStr,
  result: result.toString(),
  rateId: rr.id,
};
  }
}