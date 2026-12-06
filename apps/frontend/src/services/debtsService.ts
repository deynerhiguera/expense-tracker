import api from './api';

export interface Installment {
  period: string; // "YYYY-MM"
  amount: number;
  paid: boolean;
}

export interface Debt {
  id?: string;
  _id?: string;
  name: string;
  paymentDay: number; // day of month the installment is due (1–31)
  installments: Installment[];
  createdAt?: string;
  updatedAt?: string;
}

// Payload for creating a debt from a uniform spec; the backend expands it
// into the installment schedule.
export interface NewDebtInput {
  name: string;
  paymentDay: number;
  monthlyAmount: number;
  totalMonths: number;
  startMonth: string; // "YYYY-MM"
}

export type DebtPatch = Partial<
  Pick<Debt, 'name' | 'paymentDay' | 'installments'>
>;

export const debtsService = {
  getAll: async (): Promise<Debt[]> => {
    const response = await api.get('/debts');
    return response.data;
  },

  create: async (debt: NewDebtInput): Promise<Debt> => {
    const response = await api.post('/debts', debt);
    return response.data;
  },

  update: async (id: string, patch: DebtPatch): Promise<Debt> => {
    const response = await api.patch(`/debts/${id}`, patch);
    return response.data;
  },

  // Mark one installment paid/unpaid; the backend records (or removes) the
  // matching expense so it shows on the expenses page and in the real number.
  setInstallmentPaid: async (
    id: string,
    period: string,
    paid: boolean,
  ): Promise<Debt> => {
    const response = await api.patch(`/debts/${id}/installments/${period}`, {
      paid,
    });
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/debts/${id}`);
  },
};
