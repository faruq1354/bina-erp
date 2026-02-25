import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, IsUUID, Min } from "class-validator";
import { CementGrade, PackagingType, TruckState } from "@prisma/client";

export class CreateReceivingDto {
  @IsDateString()
  receivedAt!: string;

  @IsNumber()
  @Min(0.001)
  tons!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  deductionTons?: number = 0;

  @IsEnum(CementGrade)
  cementGrade!: CementGrade;

  @IsEnum(PackagingType)
  packaging!: PackagingType;

  @IsOptional()
  @IsUUID()
  warehouseId?: string;

  @IsOptional()
  @IsString()
  borderPoint?: string;

  @IsOptional()
  @IsString()
  truckNo?: string;

  @IsOptional()
  @IsString()
  driverName?: string;

  @IsOptional()
  @IsEnum(TruckState)
  state?: TruckState = TruckState.RECEIVED;

  @IsOptional()
  @IsString()
  notes?: string;
}