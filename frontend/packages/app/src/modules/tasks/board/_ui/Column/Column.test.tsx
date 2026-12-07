import { render, cleanup } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { Column } from './Column';
import { TaskStatus } from '@modules/tasks/_types';

jest.mock('@modules/tasks/board/_ui/TaskCard', () => ({
  TaskCard: jest.fn(({ task }: { task: any }) => (
    <div data-testid={`mock-task-card-${task.id}`}>{task.name}</div>
  )),
}));

jest.mock('@modules/tasks/details', () => ({
  TaskPopup: jest.fn(() => null),
}));

const makeColumnState = (overrides: any = {}) => ({
  items: [
    {
      id: 1,
      name: 'Task 1',
      description: '',
      status: 'TODO',
      insertedOn: '2024-01-01T00:00:00Z',
      updatedOn: '2024-01-01T00:00:00Z',
    },
  ],
  page: 1,
  loadingMore: false,
  hasMore: false,
  loading: false,
  error: null,
  ...overrides,
});

const makeStore = (columnState: any = {}) => {
  const state: any = {
    '@dashboard/columns': {
      columns: {
        TODO: makeColumnState({ ...columnState, status: 'TODO' }),
        IN_PROGRESS: makeColumnState({ status: 'IN_PROGRESS', items: [] }),
        DONE: makeColumnState({ status: 'DONE', items: [] }),
      },
      drag: {
        draggingTaskId: null,
        dragSourceStatus: null,
        dragTargetStatus: null,
      },
      move: {
        moving: false,
        error: null,
        rollbackTask: null,
        rollbackIndex: null,
        rollbackSourceStatus: null,
        targetStatus: null,
      },
      cancel: {
        cancelLoading: false,
        cancelTaskId: null,
        error: null,
        rollbackTask: null,
        rollbackIndex: null,
        rollbackSourceStatus: null,
        targetStatus: null,
      },
      viewTask: { taskId: null, task: null, loading: false, error: null },
      editTask: { taskId: null, task: null, loading: false, error: null },
    },
  };
  return configureStore({ reducer: () => state });
};

describe('Column', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders column header with label', () => {
    const store = makeStore();
    const { getByText } = render(
      <Provider store={store}>
        <Column column={{ status: TaskStatus.TODO, label: 'To do' }} />
      </Provider>,
    );
    expect(getByText('To do')).not.toBeNull();
  });

  it('renders task cards for items in the column', () => {
    const store = makeStore();
    const { getByTestId, getByText } = render(
      <Provider store={store}>
        <Column column={{ status: TaskStatus.TODO, label: 'To do' }} />
      </Provider>,
    );
    expect(getByTestId('mock-task-card-1')).not.toBeNull();
    expect(getByText('Task 1')).not.toBeNull();
  });

  it('shows loading state when loading and no items', () => {
    const store = makeStore({ items: [], loading: true });
    const { getByText } = render(
      <Provider store={store}>
        <Column column={{ status: TaskStatus.TODO, label: 'To do' }} />
      </Provider>,
    );
    expect(getByText('Loading…')).not.toBeNull();
  });

  it('shows "No tasks" when empty and not loading', () => {
    const store = makeStore({ items: [], loading: false });
    const { getByText } = render(
      <Provider store={store}>
        <Column column={{ status: TaskStatus.TODO, label: 'To do' }} />
      </Provider>,
    );
    expect(getByText('No tasks')).not.toBeNull();
  });
});
