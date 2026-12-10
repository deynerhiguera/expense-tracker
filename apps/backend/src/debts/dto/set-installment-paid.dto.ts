import { Transform } from 'class-transformer';
import { IsBoolean, IsDate, IsOptional } from 'class-validator';
import { parseDateInput } from '../../common/dates';

export class SetInstallmentPaidDto {
  @IsBoolean()
  paid: boolean;

  // When the money actually left ("YYYY-MM-DD", read as a Bogotá date).
  // Accepted for older clients but not used: the installment's expense stays
  // dated on its due day, so it counts in its own month.
  @IsOptional()
  @Transform(({ value }) => parseDateInput(value))
  @IsDate()
  paidOn?: Date;
}
