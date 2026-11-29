import { useDispatch, useSelector } from 'react-redux';
import { PageLayout } from '@taskwell/ui';
import { Header } from './_ui/header';
import { closeCreateTask } from './_slices';
import { TaskPopup } from './components/TaskPopup';
import { TasksTable } from './components/TasksTable';
import type { RootState } from './store';

export const App = () => {
  const dispatch = useDispatch();
  const createTaskOpen = useSelector((state: RootState) => state.ui.createTaskOpen);

  return (
    <PageLayout header={<Header />}>
      <TaskPopup
        open={createTaskOpen}
        onClose={() => dispatch(closeCreateTask())}
        mode="create"
      />

      <section aria-label="Tasks" data-testid="tasks-table-outlet">
        <TasksTable />
      </section>
    </PageLayout>
  );
};

App.displayName = 'App';
