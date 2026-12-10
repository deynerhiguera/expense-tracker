import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Expense } from './schemas/expense.schema';
import { Debt } from '../debts/schemas/debt.schema';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { LocalRange } from '../common/dates';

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

  // Paying (or un-paying) an installment's expense here pays (or un-pays)
  // the installment on the debts page too.
  async update(id: string, userId: string, updateExpenseDto: UpdateExpenseDto) {
    if (updateExpenseDto.paid !== undefined) {
      const current = await this.expenseModel.findOne({ _id: id, userId });
      if (current?.debtId) {
        const debt = await this.debtModel.findOne({
          _id: current.debtId,
          userId,
        });
        if (debt?.archivedAt) {
          throw new ConflictException(
            'This installment belongs to an archived debt. Restore the debt to change it.',
          );
        }
      }
    }
    const expense = await this.expenseModel.findOneAndUpdate(
      { _id: id, userId },
      updateExpenseDto,
      { returnDocument: 'after' },
    );
    if (
      expense?.debtId &&
      expense.debtPeriod &&
      updateExpenseDto.paid !== undefined
    ) {
      await this.debtModel.updateOne(
        {
          _id: expense.debtId,
          userId,
          'installments.period': expense.debtPeriod,
        },
        { $set: { 'installments.$.paid': expense.paid } },
      );
    }
    return expense;
  }

  // An installment's expense lives as long as the installment: change the
  // debt (or delete it) instead.
  async remove(id: string, userId: string) {
    const expense = await this.expenseModel.findOne({ _id: id, userId });
    if (expense?.debtId) {
      throw new ConflictException(
        'This expense is a debt installment. Mark it paid or unpaid, or edit the debt on the debts page.',
      );
    }
    return this.expenseModel.findOneAndDelete({ _id: id, userId });
  }

  async getMonthlyTotal(userId: string, { start, end }: LocalRange) {
    const result = await this.expenseModel.aggregate<{
      _id: null;
      total: number;
    }>([
      { $match: { userId, date: { $gte: start, $lte: end } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    return result[0] || { _id: null, total: 0 };
  }

  async getByCategory(userId: string, { start, end }: LocalRange) {
    return this.expenseModel.aggregate([
      { $match: { userId, date: { $gte: start, $lte: end } } },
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
