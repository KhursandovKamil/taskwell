import { BrowserRouter, Routes, Route } from 'react-router-dom';

import { RequireAuth, RequireGuest } from '@/app/RequireAuth';
import { AuthLayout } from '@/app/AuthLayout';
import { MainLayout } from '@/app/MainLayout';

import { LoginPage } from '@modules/auth/login';
import { SignupPage } from '@modules/auth/signup';
import { RegisterUserPage } from '@modules/auth/register-user';
import { VerifyEmailPage } from '@modules/auth/verify-email';
import { ForgotPasswordPage } from '@modules/auth/forgot-password';
import { ResetPasswordPage } from '@modules/auth/reset-password';
import { DashboardBoard } from '@modules/tasks/board';
import { TasksTable } from '@modules/tasks/table/TasksTable';
import { NotificationsListPage } from '@modules/notifications/list';

export interface RouterProps {
  children?: React.ReactNode;
}

export const Router = () => (
  <BrowserRouter>
    <Routes>
      <Route element={<AuthLayout />}>
        <Route
          path="/login"
          element={
            <RequireGuest>
              <LoginPage />
            </RequireGuest>
          }
        />
        <Route
          path="/signup"
          element={
            <RequireGuest>
              <SignupPage />
            </RequireGuest>
          }
        />
        <Route
          path="/verify-email"
          element={
            <RequireGuest>
              <VerifyEmailPage />
            </RequireGuest>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <RequireGuest>
              <ForgotPasswordPage />
            </RequireGuest>
          }
        />
        <Route
          path="/reset-password"
          element={
            <RequireGuest>
              <ResetPasswordPage />
            </RequireGuest>
          }
        />
        <Route
          path="/register-user"
          element={
            <RequireAuth>
              <RegisterUserPage />
            </RequireAuth>
          }
        />
      </Route>

      <Route element={<MainLayout />}>
        <Route
          path="/"
          element={
            <RequireAuth>
              <DashboardBoard />
            </RequireAuth>
          }
        />
        <Route
          path="/tasks"
          element={
            <RequireAuth>
              <TasksTable />
            </RequireAuth>
          }
        />
        <Route
          path="/notifications"
          element={
            <RequireAuth>
              <NotificationsListPage />
            </RequireAuth>
          }
        />
        <Route
          path="/users"
          element={
            <RequireAuth>
              <div>Users</div>
            </RequireAuth>
          }
        />
      </Route>
    </Routes>
  </BrowserRouter>
);
