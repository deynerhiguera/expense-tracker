import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Income extends Document {
  @Prop({ required: true })
  source: string;

  @Prop({ required: true, type: Number })
  amount: number;

  @Prop({ required: true })
  date: Date;

  @Prop({ required: true })
  userId: string;
}

export const IncomeSchema = SchemaFactory.createForClass(Income);
