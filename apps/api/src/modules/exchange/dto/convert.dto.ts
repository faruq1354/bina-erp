import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ExchangePolicy } from './exchange-policy.dto';

export class ConvertQueryDto {
  @IsString()
  amount!: string;

  @IsString()
  from!: string;

  @IsString()
  to!: string;

  @IsOptional()
  @IsString()
  at?: string;

  @IsOptional()
  @IsEnum(ExchangePolicy)
  policy?: ExchangePolicy; // strict | latest
}