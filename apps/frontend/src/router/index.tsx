import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '../components/layouts/MainLayout';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { Dashboard } from '../features/dashboard/pages/Dashboard';
import { ExpensesList } from '../features/expenses/pages/ExpensesList';
import { AddExpense } from '../features/expenses/pages/AddExpense';
import { IncomeList } from '../features/income/pages/IncomeList';
import { DebtsList } from '../features/debts/pages/DebtsList';
import { Analytics } from '../features/analytics/pages/Analytics';
import { Settings } from '../features/settings/pages/Settings';
import { Login } from '../features/auth/pages/Login';

export const Router: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/expenses" element={<ExpensesList />} />
                  <Route path="/expenses/add" element={<AddExpense />} />
                  <Route path="/income" element={<IncomeList />} />
                  <Route path="/debts" element={<DebtsList />} />
                  <Route path="/analytics" element={<Analytics />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </MainLayout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
};
