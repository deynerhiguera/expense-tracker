import { Controller, Get, Query } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { rangeFromQuery } from '../common/date-params';

// Dates are local calendar days in America/Bogota (see common/dates.ts).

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
    return this.analyticsService.getSummary(
      user.id,
      rangeFromQuery({ from, to, date }),
    );
  }

  @Get('by-category')
  getExpensesByCategory(
    @CurrentUser() user: AuthenticatedUser,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('date') date?: string,
  ) {
    return this.analyticsService.getExpensesByCategory(
      user.id,
      rangeFromQuery({ from, to, date }),
    );
  }

  @Get('trend')
  getMonthlyTrend(
    @CurrentUser() user: AuthenticatedUser,
    @Query('months') months: string = '6',
  ) {
    const n = Number.parseInt(months, 10);
    return this.analyticsService.getMonthlyTrend(
      user.id,
      Number.isFinite(n) && n > 0 ? Math.min(n, 120) : 6,
    );
  }

  @Get('top-expenses')
  getTopExpenses(
    @CurrentUser() user: AuthenticatedUser,
    @Query('limit') limit: string = '10',
  ) {
    return this.analyticsService.getTopExpenses(user.id, parseInt(limit, 10));
  }
}
