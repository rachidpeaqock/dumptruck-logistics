import {
  IsEnum,
  IsNumber,
  IsString,
  IsOptional,
  IsBoolean,
  IsDateString,
  Min,
} from 'class-validator';
import { MaterialType, QuantityUnit, PricingModel } from '@prisma/client';

export class CreateOrderDto {
  @IsEnum(MaterialType)
  materialType: MaterialType;

  @IsNumber()
  @Min(0.1)
  quantity: number;

  @IsEnum(QuantityUnit)
  unit: QuantityUnit;

  @IsOptional()
  @IsString()
  materialNotes?: string;

  @IsString()
  pickupAddress: string;

  @IsNumber()
  pickupLat: number;

  @IsNumber()
  pickupLng: number;

  @IsString()
  dropoffAddress: string;

  @IsNumber()
  dropoffLat: number;

  @IsNumber()
  dropoffLng: number;

  @IsEnum(PricingModel)
  pricingModel: PricingModel;

  @IsOptional()
  @IsNumber()
  budgetAmount?: number;

  @IsOptional()
  @IsDateString()
  scheduledFor?: string;

  @IsOptional()
  @IsBoolean()
  isMultiTrip?: boolean;

  @IsOptional()
  @IsNumber()
  tripCount?: number;
}
