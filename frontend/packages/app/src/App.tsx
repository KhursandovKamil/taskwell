import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Routes, Route } from 'react-router-dom';
import { PageLayout } from '@taskwell/ui';
import { AppHeader } from '@ui/AppHeader';
import { TaskPopup } from '@modules/tasks/details/TaskPopup';
import { ToastStack } from '@modules/notifications/_ui';
import { NotificationsWebSocketListener } from '@modules/notifications/_ui/NotificationsWebSocketListener';
import { DashboardBoard } from '@modules/tasks/board';
import { TasksTable } from '@modules/tasks/table/TasksTable';
import { NotificationsListPage } from '@modules/notifications/list';
import { dashboardSlice } from '@modules/tasks/board/_slices';
import { DEFAULT_PAGE_SIZE } from '@consts/pagination';
import { Router } from '@/app/Router';
import { TaskStatus } from '@modules/tasks/_types';

export const App = () => {
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const dispatch = useDispatch();

  return (
    <Router>
      <PageLayout
        header={
          <AppHeader
            isOpen={createTaskOpen}
            onToggle={() => setCreateTaskOpen((open) => !open)}
          />
        }
      >
        <TaskPopup
          open={createTaskOpen}
          onClose={() => setCreateTaskOpen(false)}
          mode="create"
          onRefetch={() =>
            dispatch(
              dashboardSlice.actions.loadColumnTasks({
                status: TaskStatus.TODO,
                page: 1,
                size: DEFAULT_PAGE_SIZE,
              }),
            )
          }
        />

        <ToastStack />
        <NotificationsWebSocketListener />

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
      </PageLayout>
    </Router>
  );
};

App.displayName = 'App';
