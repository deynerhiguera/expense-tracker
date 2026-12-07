import {
  IsString,
  IsNumber,
  IsDate,
  IsOptional,
  IsBoolean,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { parseDateInput } from '../../common/dates';

export class CreateExpenseDto {
  @IsString()
  description: string;

  @IsNumber()
  amount: number;

  @IsString()
  category: string;

  // "YYYY-MM-DD" is a Bogotá calendar day, stored at noon local time.
  @Transform(({ value }) => parseDateInput(value))
  @IsDate()
  date: Date;

  @IsOptional()
  @IsBoolean()
  paid?: boolean;

  @IsOptional()
  @IsBoolean()
  yearly?: boolean;
}
