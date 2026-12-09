import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Outlet } from 'react-router-dom';
import { PageLayout } from '@taskwell/ui';
import { AppHeader } from '@ui/AppHeader';
import { TaskPopup } from '@modules/tasks/details/TaskPopup';
import { ToastStack } from '@modules/websocket/_ui';
import { tasksDashboardSlice } from '@modules/tasks/board/_slices';
import { DEFAULT_PAGE_SIZE } from '@consts/pagination';
import { TaskStatus } from '@modules/tasks/_types';

export const MainLayout = () => {
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const dispatch = useDispatch();

  return (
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
            tasksDashboardSlice.actions.loadColumnTasks({
              status: TaskStatus.TODO,
              page: 1,
              size: DEFAULT_PAGE_SIZE,
            }),
          )
        }
      />

      <ToastStack />

      <Outlet />
    </PageLayout>
  );
};

MainLayout.displayName = 'MainLayout';
