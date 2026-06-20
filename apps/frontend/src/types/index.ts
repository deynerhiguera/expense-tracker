export interface Expense {
  id: string;
  description: string;
  amount: number;
  category: string;
  date: string;
  paid: boolean;
}

export interface Income {
  id: string;
  source: string;
  amount: number;
  date: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}
