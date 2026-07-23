import { create } from 'zustand';
import { analyticsService } from '../services/analyticsService';

export interface MonthlySummary {
  period: string;
  from?: string;
  to?: string;
  income: number;
  expenses: number;
  paid?: number;
  unpaid?: number;
  count?: number;
  balance: number;
}

export interface CategoryDatum {
  _id: string;
  amount: number;
  paid?: number;
  unpaid?: number;
  count: number;
}

interface AnalyticsStore {
  summary: MonthlySummary | null;
  categoriesData: CategoryDatum[];
  monthlyTrend: { month: string; income: number; expenses: number }[];
  topExpenses: any[];
  loading: boolean;
  error: string | null;
  fetchSummary: (query?: { from?: string; to?: string }) => Promise<void>;
  fetchExpensesByCategory: (query?: {
    from?: string;
    to?: string;
  }) => Promise<void>;
  fetchMonthlyTrend: (months?: number) => Promise<void>;
  fetchTopExpenses: (limit?: number) => Promise<void>;
}

// Back-compat aliases — older callers passed a single date string.
const fromQueryOrDate = (q?: { from?: string; to?: string } | string) => {
  if (typeof q === 'string') return { date: q };
  if (!q) return undefined;
  if (!q.from && !q.to) return undefined;
  return { from: q.from, to: q.to };
};

export const useAnalyticsStore = create<AnalyticsStore>((set) => ({
  summary: null,
  categoriesData: [],
  monthlyTrend: [],
  topExpenses: [],
  loading: false,
  error: null,

  fetchSummary: async (query) => {
    set({ loading: true, error: null });
    try {
      const data = await analyticsService.getMonthlySummary(fromQueryOrDate(query));
      set({ summary: data, loading: false });
    } catch (error) {
      set({ error: 'Failed to fetch summary', loading: false });
      throw error;
    }
  },

  fetchExpensesByCategory: async (query) => {
    set({ loading: true, error: null });
    try {
      const data = await analyticsService.getExpensesByCategory(
        fromQueryOrDate(query),
      );
      set({ categoriesData: data, loading: false });
    } catch (error) {
      set({ error: 'Failed to fetch categories', loading: false });
      throw error;
    }
  },

  fetchMonthlyTrend: async (months) => {
    set({ loading: true, error: null });
    try {
      const data = await analyticsService.getMonthlyTrend(months);
      set({ monthlyTrend: data, loading: false });
    } catch (error) {
      set({ error: 'Failed to fetch trend', loading: false });
      throw error;
    }
  },

  fetchTopExpenses: async (limit) => {
    set({ loading: true, error: null });
    try {
      const data = await analyticsService.getTopExpenses(limit);
      set({ topExpenses: data, loading: false });
    } catch (error) {
      set({ error: 'Failed to fetch top expenses', loading: false });
      throw error;
    }
  },
}));