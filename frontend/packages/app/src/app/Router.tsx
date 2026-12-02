import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { DashboardBoard } from '@modules/tasks/board';
import { TasksTable } from '@modules/tasks/table/TasksTable';
import { NotificationsListPage } from '@modules/notifications/list';

export interface RouterProps {
  children?: React.ReactNode;
}

const defaultRoutes = (
  <Routes>
    <Route
      path="/"
      element={<DashboardBoard />}
    />
    <Route
      path="/tasks"
      element={<TasksTable />}
    />
    <Route
      path="/notifications"
      element={<NotificationsListPage />}
    />
  </Routes>
);

export const Router = ({ children }: RouterProps) => (
  <BrowserRouter>{children || defaultRoutes}</BrowserRouter>
);

Router.displayName = 'Router';
