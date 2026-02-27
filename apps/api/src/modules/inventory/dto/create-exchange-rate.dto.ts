import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { CurrencyCode } from '@prisma/client';

export class CreateExchangeRateDto {
  @IsEnum(CurrencyCode)
  from!: CurrencyCode;

  @IsEnum(CurrencyCode)
  to!: CurrencyCode;

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d+(\.\d+)?$/, { message: 'rate must be numeric string like 1 or 1.2345' })
  rate!: string;

  @IsDateString()
  effectiveAt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  source?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}