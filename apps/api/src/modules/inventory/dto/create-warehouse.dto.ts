import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength, Matches } from 'class-validator';

export class CreateWarehouseDto {
  @ApiProperty({
    example: 'ERB-01',
    description: 'Unique warehouse code (A-Z, 0-9, dash/underscore).',
    maxLength: 30,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  @Matches(/^[A-Za-z0-9_-]+$/, {
    message: 'code must contain only letters, numbers, _ or -',
  })
  code!: string;

  @ApiProperty({
    example: 'Erbil Main Warehouse',
    description: 'Warehouse display name',
    maxLength: 120,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({
    example: 'Erbil, Iraq',
    description: 'Optional location / address',
    maxLength: 200,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;

  @ApiPropertyOptional({
    example: 'Main stock point for cement',
    description: 'Optional note',
    maxLength: 200,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}