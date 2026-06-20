import api from './api';

export interface Income {
  id?: string;
  _id?: string;
  source: string;
  amount: number;
  date: string;
  createdAt?: string;
  updatedAt?: string;
}

export const incomeService = {
  getAll: async (): Promise<Income[]> => {
    const response = await api.get('/income');
    return response.data;
  },

  create: async (income: Omit<Income, 'id' | '_id' | 'createdAt' | 'updatedAt'>): Promise<Income> => {
    const response = await api.post('/income', income);
    return response.data;
  },

  update: async (id: string, income: Partial<Income>): Promise<Income> => {
    const response = await api.patch(`/income/${id}`, income);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/income/${id}`);
  },

  getMonthlyTotal: async (date: string) => {
    const response = await api.get('/income/monthly/total', { params: { date } });
    return response.data;
  },
};