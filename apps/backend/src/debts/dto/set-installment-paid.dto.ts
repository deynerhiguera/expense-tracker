import { Transform } from 'class-transformer';
import { IsBoolean, IsDate, IsOptional } from 'class-validator';
import { parseDateInput } from '../../common/dates';

export class SetInstallmentPaidDto {
  @IsBoolean()
  paid: boolean;

  // When the money actually left ("YYYY-MM-DD", read as a Bogotá date).
  // Defaults to today, so catching up on an installment you were behind on
  // counts in the month you pay it.
  @IsOptional()
  @Transform(({ value }) => parseDateInput(value))
  @IsDate()
  paidOn?: Date;
}
