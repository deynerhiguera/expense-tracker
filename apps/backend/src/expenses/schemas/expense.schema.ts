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

  @Prop({ required: true })
  userId: string;
}

export const ExpenseSchema = SchemaFactory.createForClass(Expense);
