import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

class InstallmentDto {
  @Matches(/^\d{4}-\d{2}$/)
  period: string;

  @IsNumber()
  amount: number;

  @IsBoolean()
  paid: boolean;
}

// Updates can rename, change the payment day, or replace the installment
// list (used when toggling a month paid/unpaid).
export class UpdateDebtDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(31)
  paymentDay?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InstallmentDto)
  installments?: InstallmentDto[];
}
