import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { DashboardBoard } from '@modules/tasks/board';
import { TasksTable } from '@modules/tasks/table/_ui/TasksTable';

export const Router = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<DashboardBoard />} />
      <Route path="/tasks" element={<TasksTable />} />
    </Routes>
  </BrowserRouter>
);

Router.displayName = 'Router';
