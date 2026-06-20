import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { MainLayout } from '../components/layouts';
import { Dashboard } from '../features/dashboard/pages/Dashboard';
import { ExpensesList } from '../features/expenses/pages/ExpensesList';
import { AddExpense } from '../features/expenses/pages/AddExpense';

export const Router: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout><Dashboard /></MainLayout>} path="/" />
        <Route element={<MainLayout><ExpensesList /></MainLayout>} path="/expenses" />
        <Route element={<MainLayout><AddExpense /></MainLayout>} path="/expenses/add" />
        <Route element={<MainLayout><Dashboard /></MainLayout>} path="/income" />
        <Route element={<MainLayout><Dashboard /></MainLayout>} path="/analytics" />
        <Route element={<MainLayout><Dashboard /></MainLayout>} path="/settings" />
      </Routes>
    </BrowserRouter>
  );
};
