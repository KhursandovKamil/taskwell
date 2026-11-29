import { useDispatch, useSelector } from 'react-redux';
import { PageLayout } from '@ui';
import { Header } from './_ui/header';
import { closeCreateTask } from './_slices';
import { CreateTaskPopup } from './components/CreateTaskPopup';
import { TasksTable } from './components/TasksTable';
import type { RootState } from './store';

export const App = () => {
  const dispatch = useDispatch();
  const createTaskOpen = useSelector((state: RootState) => state.ui.createTaskOpen);

  return (
    <PageLayout header={<Header />}>
      <CreateTaskPopup
        open={createTaskOpen}
        onClose={() => dispatch(closeCreateTask())}
      />

      <section aria-label="Tasks" data-testid="tasks-table-outlet">
        <TasksTable />
      </section>
    </PageLayout>
  );
};

App.displayName = 'App';
