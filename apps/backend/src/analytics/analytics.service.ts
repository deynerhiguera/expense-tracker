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

  private pad(n: number): string {
    return String(n).padStart(2, '0');
  }

  private monthKey(d: Date): string {
    return `${d.getFullYear()}-${this.pad(d.getMonth() + 1)}`;
  }

  private monthRange(date: Date): { start: Date; end: Date; key: string } {
    const year = date.getFullYear();
    const month = date.getMonth();
    const start = new Date(year, month, 1, 0, 0, 0, 0);
    const end = new Date(year, month + 1, 1, 0, 0, 0, 0);
    return { start, end, key: `${year}-${this.pad(month + 1)}` };
  }

  async getSummary(userId: string, from?: Date, to?: Date) {
    // No range → all time (no date filter).
    const dateMatch = from && to ? { date: { $gte: from, $lte: to } } : {};
    const key = from
      ? `${from.getFullYear()}-${this.pad(from.getMonth() + 1)}`
      : 'all-time';

    const [expenseAgg, incomeAgg] = await Promise.all([
      this.expenseModel
        .aggregate([
          { $match: { userId, ...dateMatch } },
          {
            $group: {
              _id: null,
              total: { $sum: '$amount' },
              paid: {
                $sum: {
                  $cond: [{ $eq: ['$paid', true] }, '$amount', 0],
                },
              },
              unpaid: {
                $sum: {
                  $cond: [{ $eq: ['$paid', false] }, '$amount', 0],
                },
              },
              count: { $sum: 1 },
            },
          },
        ])
        .exec(),
      this.incomeModel
        .aggregate([
          { $match: { userId, ...dateMatch } },
          { $group: { _id: null, total: { $sum: '$amount' } } },
        ])
        .exec(),
    ]);

    const expenses = expenseAgg[0]?.total ?? 0;
    const income = incomeAgg[0]?.total ?? 0;
    return {
      period: key,
      from: from?.toISOString() ?? null,
      to: to?.toISOString() ?? null,
      income,
      expenses,
      paid: expenseAgg[0]?.paid ?? 0,
      unpaid: expenseAgg[0]?.unpaid ?? 0,
      count: expenseAgg[0]?.count ?? 0,
      balance: income - expenses,
    };
  }

  async getExpensesByCategory(userId: string, from?: Date, to?: Date) {
    // No range → all time (no date filter).
    const dateMatch = from && to ? { date: { $gte: from, $lte: to } } : {};
    return this.expenseModel
      .aggregate([
        { $match: { userId, ...dateMatch } },
        {
          $group: {
            _id: '$category',
            amount: { $sum: '$amount' },
            paid: {
              $sum: {
                $cond: [{ $eq: ['$paid', true] }, '$amount', 0],
              },
            },
            unpaid: {
              $sum: {
                $cond: [{ $eq: ['$paid', false] }, '$amount', 0],
              },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { amount: -1 } },
      ])
      .exec();
  }

  async getMonthlyTrend(
    userId: string,
    months: number = 6,
  ): Promise<MonthlyTrendData[]> {
    const now = new Date();
    const cutoff = new Date(
      now.getFullYear(),
      now.getMonth() - (months - 1),
      1,
    );

    const [expenseAgg, incomeAgg] = await Promise.all([
      this.expenseModel
        .aggregate<{ _id: { y: number; m: number }; total: number }>([
          { $match: { userId, date: { $gte: cutoff } } },
          {
            $group: {
              _id: {
                y: { $year: '$date' },
                m: { $month: '$date' },
              },
              total: { $sum: '$amount' },
            },
          },
        ])
        .exec(),
      this.incomeModel
        .aggregate<{ _id: { y: number; m: number }; total: number }>([
          { $match: { userId, date: { $gte: cutoff } } },
          {
            $group: {
              _id: {
                y: { $year: '$date' },
                m: { $month: '$date' },
              },
              total: { $sum: '$amount' },
            },
          },
        ])
        .exec(),
    ]);

    const monthMap = new Map<string, { expenses: number; income: number }>();
    for (const e of expenseAgg) {
      const key = `${e._id.y}-${this.pad(e._id.m)}`;
      const cur = monthMap.get(key) ?? { expenses: 0, income: 0 };
      cur.expenses = e.total;
      monthMap.set(key, cur);
    }
    for (const i of incomeAgg) {
      const key = `${i._id.y}-${this.pad(i._id.m)}`;
      const cur = monthMap.get(key) ?? { expenses: 0, income: 0 };
      cur.income = i.total;
      monthMap.set(key, cur);
    }

    const results: MonthlyTrendData[] = [];
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = this.monthKey(d);
      const entry = monthMap.get(key) ?? { expenses: 0, income: 0 };
      results.push({
        month: key,
        expenses: Number(entry.expenses) || 0,
        income: Number(entry.income) || 0,
      });
    }
    return results;
  }

  async getTopExpenses(userId: string, limit: number = 10) {
    return this.expenseModel
      .find({ userId })
      .sort({ amount: -1 })
      .limit(limit)
      .exec();
  }
}
