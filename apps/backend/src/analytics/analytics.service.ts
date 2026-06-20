import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Expense } from '../expenses/schemas/expense.schema';
import { Income } from '../income/schemas/income.schema';

export interface MonthlyTrendData {
  month: string;
  expenses: number;
  income: number;
}

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(Expense.name) private expenseModel: Model<Expense>,
    @InjectModel(Income.name) private incomeModel: Model<Income>,
  ) {}

  async getMonthlySummary(userId: string, date: Date) {
    const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 1);

    const totalExpenses = await this.expenseModel.aggregate([
      {
        $match: {
          userId,
          date: { $gte: startOfMonth, $lt: endOfMonth },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const totalIncome = await this.incomeModel.aggregate([
      {
        $match: {
          userId,
          date: { $gte: startOfMonth, $lt: endOfMonth },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const expenses = totalExpenses[0]?.total || 0;
    const income = totalIncome[0]?.total || 0;
    const balance = income - expenses;

    return {
      period: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      income,
      expenses,
      balance,
    };
  }

  async getExpensesByCategory(userId: string, date: Date) {
    const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 1);

    return this.expenseModel.aggregate([
      {
        $match: {
          userId,
          date: { $gte: startOfMonth, $lt: endOfMonth },
        },
      },
      {
        $group: {
          _id: '$category',
          amount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { amount: -1 } },
    ]);
  }

  async getMonthlyTrend(userId: string, months: number = 6): Promise<MonthlyTrendData[]> {
    const now = new Date();

    const results: MonthlyTrendData[] = [];

    for (let i = months - 1; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
      const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 1);

      const expenses = await this.expenseModel.aggregate([
        {
          $match: {
            userId,
            date: { $gte: startOfMonth, $lt: endOfMonth },
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]);

      const income = await this.incomeModel.aggregate([
        {
          $match: {
            userId,
            date: { $gte: startOfMonth, $lt: endOfMonth },
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]);

      results.push({
        month: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
        expenses: Number(expenses[0]?.total || 0),
        income: Number(income[0]?.total || 0),
      });
    }

    return results;
  }

  async getTopExpenses(userId: string, limit: number = 10) {
    return this.expenseModel
      .find({ userId })
      .sort({ amount: -1 })
      .limit(limit);
  }
}
