import { create } from 'zustand';
import { expensesService, type Expense } from '../services/expensesService';
import { useDebtsStore } from './debtsStore';

interface ExpenseStore {
  expenses: Expense[];
  loading: boolean;
  error: string | null;
  fetchExpenses: () => Promise<void>;
  addExpense: (expense: Omit<Expense, 'id' | '_id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateExpense: (id: string, expense: Partial<Expense>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  refreshAll: () => Promise<void>;
}

export const useExpenseStore = create<ExpenseStore>((set) => ({
  expenses: [],
  loading: false,
  error: null,

  fetchExpenses: async () => {
    set({ loading: true, error: null });
    try {
      const data = await expensesService.getAll();
      set({ expenses: data, loading: false });
    } catch (error) {
      set({ error: 'Failed to fetch expenses', loading: false });
      throw error;
    }
  },

  addExpense: async (expense) => {
    set({ loading: true, error: null });
    try {
      const newExpense = await expensesService.create(expense);
      set((state) => ({
        expenses: [newExpense, ...state.expenses],
        loading: false,
      }));
    } catch (error) {
      set({ error: 'Failed to add expense', loading: false });
      throw error;
    }
  },

  updateExpense: async (id, expense) => {
    set({ loading: true, error: null });
    try {
      const updated = await expensesService.update(id, expense);
      set((state) => ({
        expenses: state.expenses.map((e) =>
          (e.id ?? e._id) === id ? updated : e
        ),
        loading: false,
      }));
    } catch (error) {
      set({ error: 'Failed to update expense', loading: false });
      throw error;
    }
  },

  deleteExpense: async (id) => {
    set({ loading: true, error: null });
    try {
      const removed = useExpenseStore
        .getState()
        .expenses.find((e) => (e.id ?? e._id) === id);
      await expensesService.delete(id);
      set((state) => ({
        expenses: state.expenses.filter((e) => (e.id ?? e._id) !== id),
        loading: false,
      }));
      // Deleting an installment payment makes that installment unpaid again.
      if (removed?.debtId) {
        await useDebtsStore.getState().fetchDebts();
      }
    } catch (error) {
      set({ error: 'Failed to delete expense', loading: false });
      throw error;
    }
  },

  refreshAll: async () => {
    const state = useExpenseStore.getState();
    await state.fetchExpenses();
  },
}));
