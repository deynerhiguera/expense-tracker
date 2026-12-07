import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Expense } from '../expenses/schemas/expense.schema';
import { Income } from '../income/schemas/income.schema';
import {
  APP_TIME_ZONE,
  LocalRange,
  addMonths,
  firstDayOfMonth,
  localMonthKey,
  startOfLocalDay,
} from '../common/dates';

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

  private dateMatch(range: LocalRange | null) {
    // No range → all time (no date filter).
    return range ? { date: { $gte: range.start, $lte: range.end } } : {};
  }

  async getSummary(userId: string, range: LocalRange | null) {
    const dateMatch = this.dateMatch(range);

    const [expenseAgg, incomeAgg] = await Promise.all([
      this.expenseModel
        .aggregate<{
          total: number;
          paid: number;
          unpaid: number;
          count: number;
        }>([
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
        .aggregate<{
          total: number;
        }>([
          { $match: { userId, ...dateMatch } },
          { $group: { _id: null, total: { $sum: '$amount' } } },
        ])
        .exec(),
    ]);

    const expenses = expenseAgg[0]?.total ?? 0;
    const income = incomeAgg[0]?.total ?? 0;
    return {
      period: range?.period ?? 'all-time',
      from: range?.from ?? null,
      to: range?.to ?? null,
      income,
      expenses,
      paid: expenseAgg[0]?.paid ?? 0,
      unpaid: expenseAgg[0]?.unpaid ?? 0,
      count: expenseAgg[0]?.count ?? 0,
      balance: income - expenses,
    };
  }

  async getExpensesByCategory(userId: string, range: LocalRange | null) {
    const dateMatch = this.dateMatch(range);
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
    now: Date = new Date(),
  ): Promise<MonthlyTrendData[]> {
    const firstMonth = addMonths(localMonthKey(now), -(months - 1));
    const cutoff = startOfLocalDay(firstDayOfMonth(firstMonth));

    // Group by the Bogotá calendar month, not the UTC one.
    const byLocalMonth = (model: Model<Expense> | Model<Income>) =>
      (model as Model<Expense>)
        .aggregate<{ _id: string; total: number }>([
          { $match: { userId, date: { $gte: cutoff } } },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: '%Y-%m',
                  date: '$date',
                  timezone: APP_TIME_ZONE,
                },
              },
              total: { $sum: '$amount' },
            },
          },
        ])
        .exec();

    const [expenseAgg, incomeAgg] = await Promise.all([
      byLocalMonth(this.expenseModel),
      byLocalMonth(this.incomeModel),
    ]);
    const expenses = new Map(expenseAgg.map((e) => [e._id, e.total]));
    const income = new Map(incomeAgg.map((i) => [i._id, i.total]));

    return Array.from({ length: months }, (_, i) => {
      const month = addMonths(firstMonth, i);
      return {
        month,
        expenses: Number(expenses.get(month)) || 0,
        income: Number(income.get(month)) || 0,
      };
    });
  }

  async getTopExpenses(userId: string, limit: number = 10) {
    return this.expenseModel
      .find({ userId })
      .sort({ amount: -1 })
      .limit(limit)
      .exec();
  }
}
