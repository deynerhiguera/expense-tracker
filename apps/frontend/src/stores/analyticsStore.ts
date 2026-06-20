import { create } from 'zustand';
import { analyticsService } from '../services/analyticsService';

interface MonthlySummary {
  period: string;
  income: number;
  expenses: number;
  balance: number;
}

interface CategoryData {
  _id: string;
  amount: number;
  count: number;
}

interface AnalyticsStore {
  summary: MonthlySummary | null;
  categoriesData: CategoryData[];
  monthlyTrend: any[];
  topExpenses: any[];
  loading: boolean;
  error: string | null;
  fetchMonthlySummary: (date?: string) => Promise<void>;
  fetchExpensesByCategory: (date?: string) => Promise<void>;
  fetchMonthlyTrend: (months?: number) => Promise<void>;
  fetchTopExpenses: (limit?: number) => Promise<void>;
}

export const useAnalyticsStore = create<AnalyticsStore>((set) => ({
  summary: null,
  categoriesData: [],
  monthlyTrend: [],
  topExpenses: [],
  loading: false,
  error: null,

  fetchMonthlySummary: async (date) => {
    set({ loading: true, error: null });
    try {
      const data = await analyticsService.getMonthlySummary(date);
      set({ summary: data, loading: false });
    } catch (error) {
      set({ error: 'Failed to fetch summary', loading: false });
    }
  },

  fetchExpensesByCategory: async (date) => {
    set({ loading: true, error: null });
    try {
      const data = await analyticsService.getExpensesByCategory(date);
      set({ categoriesData: data, loading: false });
    } catch (error) {
      set({ error: 'Failed to fetch categories', loading: false });
    }
  },

  fetchMonthlyTrend: async (months) => {
    set({ loading: true, error: null });
    try {
      const data = await analyticsService.getMonthlyTrend(months);
      set({ monthlyTrend: data, loading: false });
    } catch (error) {
      set({ error: 'Failed to fetch trend', loading: false });
    }
  },

  fetchTopExpenses: async (limit) => {
    set({ loading: true, error: null });
    try {
      const data = await analyticsService.getTopExpenses(limit);
      set({ topExpenses: data, loading: false });
    } catch (error) {
      set({ error: 'Failed to fetch top expenses', loading: false });
    }
  },
}));
