import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

const coerceDate = (v: unknown): Date | undefined => {
  if (v === null || v === undefined) return undefined;
  if (v instanceof Date) return v;
  const d = new Date(v as string | number);
  return isNaN(d.getTime()) ? undefined : d;
};

@Schema({ timestamps: true })
export class Income extends Document {
  @Prop({ required: true })
  source: string;

  @Prop({ required: true, type: Number })
  amount: number;

  @Prop({
    required: true,
    type: Date,
    set: coerceDate,
  })
  date: Date;

  @Prop({ required: true })
  userId: string;
}

export const IncomeSchema = SchemaFactory.createForClass(Income);
