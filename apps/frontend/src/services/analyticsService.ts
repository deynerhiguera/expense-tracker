import api from './api';

export const analyticsService = {
  getMonthlySummary: async (date?: string) => {
    const response = await api.get('/analytics/summary', { 
      params: { date: date || new Date().toISOString() } 
    });
    return response.data;
  },

  getExpensesByCategory: async (date?: string) => {
    const response = await api.get('/analytics/by-category', { 
      params: { date: date || new Date().toISOString() } 
    });
    return response.data;
  },

  getMonthlyTrend: async (months?: number) => {
    const response = await api.get('/analytics/trend', { 
      params: { months: months || 6 } 
    });
    return response.data;
  },

  getTopExpenses: async (limit?: number) => {
    const response = await api.get('/analytics/top-expenses', { 
      params: { limit: limit || 10 } 
    });
    return response.data;
  },
};
