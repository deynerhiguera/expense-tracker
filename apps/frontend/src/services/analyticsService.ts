import api from './api';

export interface DateRangeQuery {
  from?: string;
  to?: string;
}

// Build the query params for a range request.
// - string  → treated as a single reference date (back-compat)
// - {from,to} with at least one bound → sent as-is
// - undefined / empty → NO params, which the backend reads as "all time"
//   (no date filter). This is what makes the "All time" preset work.
const buildRangeParams = (
  query?: DateRangeQuery | string,
): Record<string, string> => {
  if (typeof query === 'string') return { date: query };
  if (query && (query.from || query.to)) {
    return { from: query.from ?? '', to: query.to ?? '' };
  }
  return {};
};

export const analyticsService = {
  getMonthlySummary: async (query?: DateRangeQuery | string) => {
    const response = await api.get('/analytics/summary', {
      params: buildRangeParams(query),
    });
    return response.data;
  },

  getExpensesByCategory: async (query?: DateRangeQuery | string) => {
    const response = await api.get('/analytics/by-category', {
      params: buildRangeParams(query),
    });
    return response.data;
  },

  getMonthlyTrend: async (months?: number) => {
    const response = await api.get('/analytics/trend', {
      params: { months: months || 6 },
    });
    return response.data;
  },

  getTopExpenses: async (limit?: number) => {
    const response = await api.get('/analytics/top-expenses', {
      params: { limit: limit || 10 },
    });
    return response.data;
  },
};