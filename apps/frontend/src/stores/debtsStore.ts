import { create } from 'zustand';
import {
  debtsService,
  type Debt,
  type DebtPatch,
  type NewDebtInput,
} from '../services/debtsService';
import { useExpenseStore } from './expenseStore';

const idOf = (d: Debt) => d.id ?? d._id ?? '';

interface DebtsStore {
  debts: Debt[];
  loading: boolean;
  error: string | null;
  fetchDebts: () => Promise<void>;
  addDebt: (debt: NewDebtInput) => Promise<void>;
  updateDebt: (id: string, patch: DebtPatch) => Promise<void>;
  deleteDebt: (id: string) => Promise<void>; // archives it
  restoreDebt: (id: string) => Promise<void>;
  // Toggle a single installment month paid/unpaid (optimistic). Its expense
  // follows: paid or unpaid, never removed.
  togglePeriod: (id: string, period: string) => Promise<void>;
}

export const useDebtsStore = create<DebtsStore>((set, get) => ({
  debts: [],
  loading: false,
  error: null,

  fetchDebts: async () => {
    set({ loading: true, error: null });
    try {
      const data = await debtsService.getAll();
      set({ debts: data, loading: false });
    } catch (error) {
      set({ error: 'Failed to fetch debts', loading: false });
      throw error;
    }
  },

  addDebt: async (debt) => {
    await debtsService.create(debt);
    await get().fetchDebts();
    // Each installment got its expense.
    await useExpenseStore.getState().fetchExpenses();
  },

  updateDebt: async (id, patch) => {
    await debtsService.update(id, patch);
    await get().fetchDebts();
    await useExpenseStore.getState().fetchExpenses();
  },

  deleteDebt: async (id) => {
    await debtsService.delete(id);
    // Archived, not removed: reload for archivedAt and lastPaymentDate.
    await get().fetchDebts();
    // Its unpaid installment expenses went with it.
    await useExpenseStore.getState().fetchExpenses();
  },

  restoreDebt: async (id) => {
    await debtsService.restore(id);
    await get().fetchDebts();
    // Its unpaid installment expenses are back.
    await useExpenseStore.getState().fetchExpenses();
  },

  togglePeriod: async (id, period) => {
    const debt = get().debts.find((d) => idOf(d) === id);
    if (!debt) return;

    const target = debt.installments.find((inst) => inst.period === period);
    if (!target) return;
    const paid = !target.paid;
    const installments = debt.installments.map((inst) =>
      inst.period === period ? { ...inst, paid } : inst,
    );

    // Optimistic update so the checkbox feels instant.
    set((state) => ({
      debts: state.debts.map((d) =>
        idOf(d) === id ? { ...d, installments } : d,
      ),
    }));

    try {
      await debtsService.setInstallmentPaid(id, period, paid);
      // The linked expense changed server-side; refresh so the expenses page
      // and the dashboard pick it up.
      await useExpenseStore.getState().fetchExpenses();
    } catch (error) {
      // Revert on failure.
      set((state) => ({
        debts: state.debts.map((d) => (idOf(d) === id ? debt : d)),
      }));
      throw error;
    }
  },
}));
