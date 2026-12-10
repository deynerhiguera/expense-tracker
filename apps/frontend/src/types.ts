export interface Expense {
  _id?: string;
  id?: string;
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

export interface Income {
  _id?: string;
  id?: string;
  source: string;
  amount: number;
  date: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  _id?: string;
  id?: string;
  name: string;
  icon?: string;
  color?: string;
  createdAt?: string;
  updatedAt?: string;
}