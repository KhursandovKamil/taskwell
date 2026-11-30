import { useState } from 'react';
import { PageLayout } from '@taskwell/ui';
import { Header } from '@ui/Header';
import { TaskPopup } from '@modules/tasks/details/_ui/TaskPopup';
import { Router } from '@/app/Router';

export const App = () => {
  const [createTaskOpen, setCreateTaskOpen] = useState(false);

  return (
    <PageLayout
      header={
        <Header
          isOpen={createTaskOpen}
          onToggle={() => setCreateTaskOpen((open) => !open)}
        />
      }
    >
      <TaskPopup open={createTaskOpen} onClose={() => setCreateTaskOpen(false)} mode="create" />

      <Router />
    </PageLayout>
  );
};

App.displayName = 'App';
