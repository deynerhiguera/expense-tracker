import { create } from 'zustand';
import { incomeService, type Income } from '../services/incomeService';

interface IncomeStore {
  incomes: Income[];
  loading: boolean;
  error: string | null;
  fetchIncomes: () => Promise<void>;
  addIncome: (income: Omit<Income, 'id' | '_id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateIncome: (id: string, income: Partial<Income>) => Promise<void>;
  deleteIncome: (id: string) => Promise<void>;
}

export const useIncomeStore = create<IncomeStore>((set) => ({
  incomes: [],
  loading: false,
  error: null,

  fetchIncomes: async () => {
    set({ loading: true, error: null });
    try {
      const data = await incomeService.getAll();
      set({ incomes: data, loading: false });
    } catch (error) {
      set({ error: 'Failed to fetch incomes', loading: false });
      throw error;
    }
  },

  addIncome: async (income) => {
    set({ loading: true, error: null });
    try {
      const newIncome = await incomeService.create(income);
      set((state) => ({
        incomes: [newIncome, ...state.incomes],
        loading: false,
      }));
    } catch (error) {
      set({ error: 'Failed to add income', loading: false });
      throw error;
    }
  },

  updateIncome: async (id, income) => {
    set({ loading: true, error: null });
    try {
      const updated = await incomeService.update(id, income);
      set((state) => ({
        incomes: state.incomes.map((i) =>
          (i.id ?? i._id) === id ? updated : i
        ),
        loading: false,
      }));
    } catch (error) {
      set({ error: 'Failed to update income', loading: false });
      throw error;
    }
  },

  deleteIncome: async (id) => {
    set({ loading: true, error: null });
    try {
      await incomeService.delete(id);
      set((state) => ({
        incomes: state.incomes.filter((i) => (i.id ?? i._id) !== id),
        loading: false,
      }));
    } catch (error) {
      set({ error: 'Failed to delete income', loading: false });
      throw error;
    }
  },
}));
