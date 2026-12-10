import api from './api';

export interface Expense {
  id?: string;
  _id?: string;
  description: string;
  amount: number;
  category: string;
  date: string;
  paid?: boolean;
  yearly?: boolean; // yearly bill: `date` is the due date
  debtId?: string; // set when this expense is a debt installment (paid or not)
  debtPeriod?: string; // "YYYY-MM" of that installment
  createdAt?: string;
  updatedAt?: string;
}

export const expensesService = {
  getAll: async (): Promise<Expense[]> => {
    const response = await api.get('/expenses');
    return response.data;
  },

  create: async (expense: Omit<Expense, 'id' | '_id' | 'createdAt' | 'updatedAt'>): Promise<Expense> => {
    const response = await api.post('/expenses', expense);
    return response.data;
  },

  update: async (id: string, expense: Partial<Expense>): Promise<Expense> => {
    const response = await api.patch(`/expenses/${id}`, expense);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/expenses/${id}`);
  },

  getMonthlyTotal: async (date: string) => {
    const response = await api.get('/expenses/monthly/total', { params: { date } });
    return response.data;
  },

  getByCategory: async (date: string) => {
    const response = await api.get('/expenses/monthly/category', { params: { date } });
    return response.data;
  },
};