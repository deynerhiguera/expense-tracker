import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { parseDateInput } from '../../common/dates';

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

  @Prop({ required: true })
  userId: string;
}

export const ExpenseSchema = SchemaFactory.createForClass(Expense);
