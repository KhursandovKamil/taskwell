import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { PageLayout } from '@taskwell/ui';
import { AppHeader } from '@ui/AppHeader';
import { TaskPopup } from '@modules/tasks/details/TaskPopup';
import { ToastStack } from '@modules/notifications/_ui';
import { loadColumnTasks } from '@modules/tasks/board/_slices';
import { DEFAULT_PAGE_SIZE } from '@consts/pagination';
import { Router } from '@/app/Router';
import { TaskStatus } from '@modules/tasks/_types';

export const App = () => {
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
          dispatch(loadColumnTasks({ status: TaskStatus.TODO, page: 1, size: DEFAULT_PAGE_SIZE }))
        }
      />

      <ToastStack />

      <Router />
    </PageLayout>
  );
};

App.displayName = 'App';
