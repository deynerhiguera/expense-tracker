import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';
import { HealthController } from './health.controller';
import { ExpensesModule } from './expenses/expenses.module';
import { IncomeModule } from './income/income.module';
import { CategoriesModule } from './categories/categories.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { DebtsModule } from './debts/debts.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/jwt-auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      // Demo mode must never pick up the real .env (DB URI, admin user).
      ignoreEnvFile: process.env.DEMO_MODE === 'true',
    }),
    MongooseModule.forRoot(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/expensive-tracker',
    ),
    // Only /auth/login uses it (see AuthController): 5 attempts per minute per IP.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 5 }]),
    UsersModule,
    AuthModule,
    ExpensesModule,
    IncomeModule,
    CategoriesModule,
    AnalyticsModule,
    DebtsModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AppModule {}
