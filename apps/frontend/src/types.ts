export interface Expense {
  _id?: string;
  id?: string;
  description: string;
  amount: number;
  category: string;
  date: string;
  paid?: boolean;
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