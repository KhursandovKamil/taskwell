import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { PageLayout } from '@taskwell/ui';
import { Header } from '@ui/Header';
import { TaskPopup } from '@modules/tasks/details/_ui/TaskPopup';
import { loadColumnTasks } from '@modules/tasks/board/_slices';
import { PAGE_SIZE } from '@modules/tasks/board/_consts';
import { Router } from '@/app/Router';

export const App = () => {
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const dispatch = useDispatch();

  return (
    <PageLayout
      header={
        <Header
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
          dispatch(loadColumnTasks({ status: 'TODO', page: 1, size: PAGE_SIZE }))
        }
      />

      <Router />
    </PageLayout>
  );
};

App.displayName = 'App';
