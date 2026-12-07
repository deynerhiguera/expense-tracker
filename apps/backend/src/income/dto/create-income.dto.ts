import { IsString, IsNumber, IsDate } from 'class-validator';
import { Transform } from 'class-transformer';
import { parseDateInput } from '../../common/dates';

export class CreateIncomeDto {
  @IsString()
  source: string;

  @IsNumber()
  amount: number;

  // "YYYY-MM-DD" is a Bogotá calendar day, stored at noon local time.
  @Transform(({ value }) => parseDateInput(value))
  @IsDate()
  date: Date;
}
