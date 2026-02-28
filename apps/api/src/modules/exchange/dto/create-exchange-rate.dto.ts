import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Validate,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { CurrencyCode } from '@prisma/client';

/**
 * ✅ قفل Enterprise:
 * - from و to نباید برابر باشند
 */
@ValidatorConstraint({ name: 'FromToNotSame', async: false })
class FromToNotSameConstraint implements ValidatorConstraintInterface {
  validate(_: any, args: ValidationArguments) {
    const obj = args.object as any;
    return obj.from && obj.to && obj.from !== obj.to;
  }
  defaultMessage(args: ValidationArguments) {
    const obj = args.object as any;
    return `from and to must be different (got ${obj.from} -> ${obj.to})`;
  }
}

export class CreateExchangeRateDto {
  @ApiProperty({ enum: CurrencyCode, example: 'USD' })
  @IsEnum(CurrencyCode, { message: 'from must be a valid CurrencyCode' })
  from!: CurrencyCode;

  @ApiProperty({ enum: CurrencyCode, example: 'IQD' })
  @IsEnum(CurrencyCode, { message: 'to must be a valid CurrencyCode' })
  @Validate(FromToNotSameConstraint)
  to!: CurrencyCode;

  @ApiProperty({
    example: '140000',
    description:
      'Decimal numeric string. Examples: "1", "1.2345", "140000". Must be > 0. Up to 18 digits total, up to 6 decimals.',
  })
  @IsString({ message: 'rate must be string' })
  @IsNotEmpty({ message: 'rate is required' })
  // ✅ عدد مثبت، بدون علامت منفی، بدون فضا
  @Matches(/^\d+(\.\d+)?$/, { message: 'rate must be numeric string like 1 or 1.2345' })
  // ✅ قفل سایز: حداکثر 18 رقم کل + 6 رقم اعشار (برای enterprise کافی)
  @Matches(/^(?=.{1,25}$)\d{1,18}(\.\d{1,6})?$/, {
    message: 'rate is too large or has too many decimals (max 18 digits, max 6 decimals)',
  })
  // ✅ قفل نرخ صفر: اجازه نرخ 0 نداریم
  @Matches(/^(?!0+(\.0+)?$)\d+(\.\d+)?$/, { message: 'rate must be greater than 0' })
  rate!: string;

  @ApiProperty({
    example: '2026-02-28T10:15:00.000Z',
    description: 'ISO 8601 datetime string (UTC recommended)',
  })
  @IsDateString({}, { message: 'effectiveAt must be a valid ISO 8601 datetime string' })
  effectiveAt!: string;

  @ApiPropertyOptional({
    example: 'CBI',
    maxLength: 60,
    description: 'Source of this rate (required for updates by policy). No leading/trailing spaces.',
  })
  @IsOptional()
  @IsString({ message: 'source must be string' })
  @MaxLength(60, { message: 'source max length is 60' })
  @Matches(/^\S(.*\S)?$/, { message: 'source cannot have leading/trailing spaces' })
  source?: string;

  @ApiPropertyOptional({
    example: 'morning rate',
    maxLength: 200,
    description: 'Optional note. No leading/trailing spaces.',
  })
  @IsOptional()
  @IsString({ message: 'note must be string' })
  @MaxLength(200, { message: 'note max length is 200' })
  @Matches(/^\S(.*\S)?$/, { message: 'note cannot have leading/trailing spaces' })
  note?: string;
}