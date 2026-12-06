import { Type } from 'class-transformer';
import { IsBoolean, IsDate, IsOptional } from 'class-validator';

export class SetInstallmentPaidDto {
  @IsBoolean()
  paid: boolean;

  // When the money actually left. Defaults to now, so catching up on an
  // installment you were behind on counts in the month you pay it.
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  paidOn?: Date;
}
