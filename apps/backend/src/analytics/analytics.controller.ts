import { Controller, Get, Query } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator';

function parseRange(
  from?: string,
  to?: string,
  fallbackDate?: string,
): { from: Date; to: Date } | null {
  if (!from && !to && !fallbackDate) return null;

  const now = new Date();
  const fromDate = from ? new Date(from) : new Date(fallbackDate ?? now);
  const toDate = to ? new Date(to) : new Date(fallbackDate ?? now);
  if (!from && to) {
    fromDate.setDate(1);
    fromDate.setHours(0, 0, 0, 0);
  }
  toDate.setHours(23, 59, 59, 999);
  return { from: fromDate, to: toDate };
}

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('summary')
  getMonthlySummary(
    @CurrentUser() user: AuthenticatedUser,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('date') date?: string,
  ) {
    const range = parseRange(from, to, date);
    return this.analyticsService.getSummary(
      user.id,
      range?.from,
      range?.to,
    );
  }

  @Get('by-category')
  getExpensesByCategory(
    @CurrentUser() user: AuthenticatedUser,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('date') date?: string,
  ) {
    const range = parseRange(from, to, date);
    return this.analyticsService.getExpensesByCategory(
      user.id,
      range?.from,
      range?.to,
    );
  }

  @Get('trend')
  getMonthlyTrend(
    @CurrentUser() user: AuthenticatedUser,
    @Query('months') months: string = '6',
  ) {
    return this.analyticsService.getMonthlyTrend(user.id, parseInt(months, 10));
  }

  @Get('top-expenses')
  getTopExpenses(
    @CurrentUser() user: AuthenticatedUser,
    @Query('limit') limit: string = '10',
  ) {
    return this.analyticsService.getTopExpenses(user.id, parseInt(limit, 10));
  }
}
