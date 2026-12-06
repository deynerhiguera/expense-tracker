import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Expense } from './schemas/expense.schema';
import { Debt } from '../debts/schemas/debt.schema';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';

@Injectable()
export class ExpensesService {
  constructor(
    @InjectModel(Expense.name) private expenseModel: Model<Expense>,
    @InjectModel(Debt.name) private debtModel: Model<Debt>,
  ) {}

  async create(userId: string, createExpenseDto: CreateExpenseDto) {
    const expense = new this.expenseModel({
      ...createExpenseDto,
      userId,
    });
    return expense.save();
  }

  async findAll(userId: string) {
    return this.expenseModel.find({ userId }).sort({ date: -1 });
  }

  async findOne(id: string, userId: string) {
    return this.expenseModel.findOne({ _id: id, userId });
  }

  async update(id: string, userId: string, updateExpenseDto: UpdateExpenseDto) {
    return this.expenseModel.findOneAndUpdate(
      { _id: id, userId },
      updateExpenseDto,
      { new: true },
    );
  }

  async remove(id: string, userId: string) {
    const expense = await this.expenseModel.findOneAndDelete({ _id: id, userId });
    // A deleted installment payment means that installment is unpaid again.
    if (expense?.debtId && expense.debtPeriod) {
      await this.debtModel.updateOne(
        { _id: expense.debtId, userId, 'installments.period': expense.debtPeriod },
        { $set: { 'installments.$.paid': false } },
      );
    }
    return expense;
  }

  async getMonthlyTotal(userId: string, date: Date) {
    const start = new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
    const end = new Date(date.getFullYear(), date.getMonth() + 1, 1, 0, 0, 0, 0);

    const result = await this.expenseModel.aggregate<{
      _id: null;
      total: number;
    }>([
      { $match: { userId, date: { $gte: start, $lt: end } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    return result[0] || { _id: null, total: 0 };
  }

  async getByCategory(userId: string, date: Date) {
    const start = new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
    const end = new Date(date.getFullYear(), date.getMonth() + 1, 1, 0, 0, 0, 0);

    return this.expenseModel.aggregate([
      { $match: { userId, date: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);
  }
}
