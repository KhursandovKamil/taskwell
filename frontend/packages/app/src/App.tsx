import { useDispatch, useSelector } from 'react-redux';
import { PageLayout } from '@ui';
import { Header } from './_ui/header';
import { closeCreateTask } from './_slices';
import { CreateTaskPopup } from './components/CreateTaskPopup';
import { TasksTable } from './components/TasksTable';
import type { RootState } from './store';

/**
 * Root-route page layout (app shell).
 *
 * - Header (from @ui-composed atoms): menu icon top left, `+ Create task`
 *   button top right. The button toggles `ui.createTaskOpen` in Redux.
 * - CreateTaskPopup renders the @ui SidePopup when `ui.createTaskOpen` is
 *   true, anchored to the right edge as a 500px panel, and hosts the
 *   create-task form built in ticket 07.
 * - Main outlet below the header hosts the tasks table (ticket 06) with
 *   pagination, sorting and filtering.
 */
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
