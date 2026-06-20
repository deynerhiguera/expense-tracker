import { Controller, Get, Query } from '@nestjs/common';
import { AnalyticsService, MonthlyTrendData } from './analytics.service';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('summary')
  getMonthlySummary(@Query('date') date: string = new Date().toISOString()) {
    const userId = 'test-user';
    return this.analyticsService.getMonthlySummary(userId, new Date(date));
  }

  @Get('by-category')
  getExpensesByCategory(@Query('date') date: string = new Date().toISOString()) {
    const userId = 'test-user';
    return this.analyticsService.getExpensesByCategory(userId, new Date(date));
  }

  @Get('trend')
  getMonthlyTrend(@Query('months') months: string = '6') {
    const userId = 'test-user';
    return this.analyticsService.getMonthlyTrend(userId, parseInt(months));
  }

  @Get('top-expenses')
  getTopExpenses(@Query('limit') limit: string = '10') {
    const userId = 'test-user';
    return this.analyticsService.getTopExpenses(userId, parseInt(limit));
  }
}
