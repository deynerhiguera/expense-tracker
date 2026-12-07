import { useEffect } from 'react';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { useExpenseStore } from '../stores/expenseStore';
import { useIncomeStore } from '../stores/incomeStore';
import { localDateKey } from '../utils/dates';

interface DateRange {
  from: Date;
  to: Date;
}

interface Options {
  trendMonths?: number;
}

/**
 * Centralized sync hook.
 *
 * Every page that renders analytics (Dashboard, Analytics) calls this once.
 * It refetches:
 *   - monthly trend whenever expenses/incomes/trendMonths change
 *   - summary + by-category whenever range, expenses, or incomes change
 *
 * The summary and by-category are sent `from` / `to` so they reflect the
 * whole selected range, not just a single month.
 */
export function useAnalyticsSync(range: DateRange | null, options: Options = {}) {
  const { trendMonths = 6 } = options;
  const expenses = useExpenseStore((s) => s.expenses);
  const incomes = useIncomeStore((s) => s.incomes);

  const {
    fetchSummary,
    fetchExpensesByCategory,
    fetchMonthlyTrend,
  } = useAnalyticsStore();

  // The API reads from/to as Bogotá calendar days.
  const fromKey = range ? localDateKey(range.from) : undefined;
  const toKey = range ? localDateKey(range.to) : undefined;

  // Trend refresh
  useEffect(() => {
    fetchMonthlyTrend(trendMonths);
  }, [expenses, incomes, trendMonths, fetchMonthlyTrend]);

  // Summary + by-category refresh against the full range
  useEffect(() => {
    if (range) {
      fetchSummary({ from: fromKey, to: toKey });
      fetchExpensesByCategory({ from: fromKey, to: toKey });
    } else {
      fetchSummary();
      fetchExpensesByCategory();
    }
  }, [
    fromKey,
    toKey,
    expenses,
    incomes,
    fetchSummary,
    fetchExpensesByCategory,
  ]);
}