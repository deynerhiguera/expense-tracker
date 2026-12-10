import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { parseDateInput } from '../../common/dates';
import {
  DEBT_LINK_INDEX_KEY,
  DEBT_LINK_INDEX_OPTIONS,
} from '../../debts/installment-expenses';

@Schema({ timestamps: true })
export class Expense extends Document {
  @Prop({ required: true })
  description: string;

  @Prop({ required: true, type: Number })
  amount: number;

  @Prop({ required: true })
  category: string;

  @Prop({
    required: true,
    type: Date,
    set: parseDateInput,
  })
  date: Date;

  @Prop({ default: false })
  paid: boolean;

  // Yearly bill (e.g. SOAT): `date` is when it's due; the dashboard spreads
  // it into a monthly amount to set aside.
  @Prop({ default: false })
  yearly: boolean;

  // Set when the expense mirrors a debt installment (see DebtsService): every
  // installment has one, paid or not, and its paid state follows the
  // installment's. Such an expense can't be deleted on its own.
  @Prop()
  debtId?: string;

  @Prop()
  debtPeriod?: string; // "YYYY-MM" of the installment

  @Prop({ required: true })
  userId: string;
}

export const ExpenseSchema = SchemaFactory.createForClass(Expense);
// One expense per debt + period.
ExpenseSchema.index(DEBT_LINK_INDEX_KEY, DEBT_LINK_INDEX_OPTIONS);
