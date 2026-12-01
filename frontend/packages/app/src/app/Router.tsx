import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { DashboardBoard } from '@modules/tasks/board';
import { TasksTable } from '@modules/tasks/table/TasksTable';
import { NotificationsListPage } from '@modules/notifications/_ui';

export const Router = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<DashboardBoard />} />
      <Route path="/tasks" element={<TasksTable />} />
      <Route path="/notifications" element={<NotificationsListPage />} />
    </Routes>
  </BrowserRouter>
);

Router.displayName = 'Router';
