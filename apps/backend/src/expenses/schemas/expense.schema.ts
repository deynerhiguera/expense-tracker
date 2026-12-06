import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

const coerceDate = (v: unknown): Date | undefined => {
  if (v === null || v === undefined) return undefined;
  if (v instanceof Date) return v;
  const d = new Date(v as string | number);
  return isNaN(d.getTime()) ? undefined : d;
};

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
    set: coerceDate,
  })
  date: Date;

  @Prop({ default: false })
  paid: boolean;

  // Yearly bill (e.g. SOAT): `date` is when it's due; the dashboard spreads
  // it into a monthly amount to set aside.
  @Prop({ default: false })
  yearly: boolean;

  // Set when the expense records a paid debt installment (see DebtsService).
  // Deleting the expense un-marks that installment.
  @Prop()
  debtId?: string;

  @Prop()
  debtPeriod?: string; // "YYYY-MM" of the installment

  @Prop({ required: true })
  userId: string;
}

export const ExpenseSchema = SchemaFactory.createForClass(Expense);
ExpenseSchema.index({ userId: 1, debtId: 1, debtPeriod: 1 });
