import { IsInt, IsNumber, IsString, Matches, Max, Min } from 'class-validator';

// Debts are created from a uniform spec (equal monthly installments); the
// service expands it into the per-installment schedule. Irregular debts are
// seeded server-side with an explicit installment list.
export class CreateDebtDto {
  @IsString()
  name: string;

  @IsInt()
  @Min(1)
  @Max(31)
  paymentDay: number;

  @IsNumber()
  @Min(0)
  monthlyAmount: number;

  @IsInt()
  @Min(1)
  totalMonths: number;

  @Matches(/^\d{4}-\d{2}$/, {
    message: 'startMonth must be formatted as YYYY-MM',
  })
  startMonth: string;
}
