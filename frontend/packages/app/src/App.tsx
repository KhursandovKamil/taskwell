import { useState } from 'react';
import { PageLayout } from '@taskwell/ui';
import { Header } from '@ui/Header';
import { TaskPopup } from '@modules/tasks/details/_ui/TaskPopup';
import { TasksTable } from '@modules/tasks/table/_ui/TasksTable';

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

      <section aria-label="Tasks" data-testid="tasks-table-outlet">
        <TasksTable />
      </section>
    </PageLayout>
  );
};

App.displayName = 'App';
