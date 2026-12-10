import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

// A single installment of a debt. Amounts can vary between installments,
// so irregular plans (uneven payments) are represented naturally.
@Schema({ _id: false })
export class Installment {
  @Prop({ required: true })
  period: string; // "YYYY-MM"

  @Prop({ required: true, type: Number })
  amount: number;

  @Prop({ default: false })
  paid: boolean;
}

export const InstallmentSchema = SchemaFactory.createForClass(Installment);

@Schema({ timestamps: true })
export class Debt extends Document {
  @Prop({ required: true })
  name: string;

  // Day of the month the installment is due (1–31).
  @Prop({ required: true, type: Number })
  paymentDay: number;

  @Prop({ type: [InstallmentSchema], default: [] })
  installments: Installment[];

  @Prop({ required: true })
  userId: string;

  // Set when the debt is deleted: it is archived, not removed, so its paid
  // history stays. Archived debts are read-only until restored.
  @Prop({ type: Date, default: null })
  archivedAt?: Date | null;
}

export const DebtSchema = SchemaFactory.createForClass(Debt);
