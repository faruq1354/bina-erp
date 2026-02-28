import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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
  @ApiProperty({ enum: CurrencyCode, example: 'USD' })
  @IsEnum(CurrencyCode)
  from!: CurrencyCode;

  @ApiProperty({ enum: CurrencyCode, example: 'IQD' })
  @IsEnum(CurrencyCode)
  to!: CurrencyCode;

  // نرخ را string نگه می‌داریم چون Decimal است و دقت مالی مهم است
  @ApiProperty({
    example: '131000',
    description: 'Decimal as string. Example: "1" or "1.2345" or "131000"',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\d+(\.\d+)?$/, {
    message: 'rate must be numeric string like 1 or 1.2345',
  })
  rate!: string;

  @ApiProperty({
    example: '2026-02-28T10:15:00.000Z',
    description: 'ISO 8601 datetime string',
  })
  @IsDateString()
  effectiveAt!: string;

  @ApiPropertyOptional({ example: 'company', maxLength: 60 })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  source?: string;

  @ApiPropertyOptional({ example: 'morning rate', maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}