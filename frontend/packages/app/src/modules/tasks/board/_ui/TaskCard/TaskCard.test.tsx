import { render, fireEvent, cleanup } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { TaskCard } from './TaskCard';
import type { TaskListDTO } from '@modules/tasks/board/_types';
import { TaskStatus } from '@modules/tasks/_types';

jest.mock('@modules/tasks/_ui/StatusBadge', () => ({
  StatusBadge: jest.fn(({ status }: { status: string }) => (
    <span data-testid="mock-status-badge">{status}</span>
  )),
}));

jest.mock('@taskwell/ui', () => ({
  Modal: jest.fn(({ children }: { children: any }) => (
    <div data-testid="mock-modal">{children}</div>
  )),
  Header: jest.fn(({ children }: any) => (
    <div data-testid="mock-header">{children}</div>
  )),
  Button: jest.fn(({ children, onClick, ...props }: any) => (
    <button
      data-testid="mock-button"
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  )),
}));

const makeTask = (overrides: Partial<TaskListDTO> = {}): TaskListDTO => ({
  id: 1,
  name: 'Test Task',
  description: 'A test task',
  status: 'TODO',
  insertedOn: '2024-01-01T00:00:00Z',
  updatedOn: '2024-01-01T00:00:00Z',
  ...overrides,
});

const makeStore = (overrides: any = {}) => {
  const state: any = {
    '@dashboard/columns': {
      drag: {
        draggingTaskId: null,
        dragSourceStatus: null,
        dragTargetStatus: null,
      },
      cancel: { cancelLoading: false, cancelTaskId: null, error: null },
      viewTask: { taskId: null, task: null, loading: false, error: null },
      ...overrides,
    },
  };
  return configureStore({ reducer: () => state });
};

describe('TaskCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders task name', () => {
    const store = makeStore();
    const task = makeTask();
    const { getByText } = render(
      <Provider store={store}>
        <TaskCard
          task={task}
          columnStatus={TaskStatus.TODO}
        />
      </Provider>,
    );
    expect(getByText('Test Task')).not.toBeNull();
  });

  it('renders cancel button', () => {
    const store = makeStore();
    const task = makeTask();
    const { getByTestId } = render(
      <Provider store={store}>
        <TaskCard
          task={task}
          columnStatus={TaskStatus.TODO}
        />
      </Provider>,
    );
    expect(getByTestId(`task-card-cancel-${task.id}`)).not.toBeNull();
  });

  it('is draggable', () => {
    const store = makeStore();
    const task = makeTask();
    const { getByTestId } = render(
      <Provider store={store}>
        <TaskCard
          task={task}
          columnStatus={TaskStatus.TODO}
        />
      </Provider>,
    );
    const card = getByTestId(`task-card-${task.id}`);
    expect(card.getAttribute('draggable')).toBe('true');
  });

  it('opens popover and calls onViewTask when View button is clicked', () => {
    const store = makeStore({
      viewTask: {
        taskId: 1,
        task: {
          id: 1,
          name: 'Test Task',
          description: '',
          status: 'TODO',
          insertedOn: '2024-01-01T00:00:00Z',
          updatedOn: '2024-01-01T00:00:00Z',
          checklistItems: [],
        },
        loading: false,
        error: null,
      },
    });
    const task = makeTask();
    const onViewTask = jest.fn();
    const { getByTestId } = render(
      <Provider store={store}>
        <TaskCard
          task={task}
          columnStatus={TaskStatus.TODO}
          onViewTask={onViewTask}
        />
      </Provider>,
    );
    const card = getByTestId(`task-card-${task.id}`);
    fireEvent.click(card);
    expect(getByTestId(`task-card-view-${task.id}`)).not.toBeNull();
    fireEvent.click(getByTestId(`task-card-view-${task.id}`));
    expect(onViewTask).toHaveBeenCalledWith(task.id);
  });

  it('opens popover and calls onEditTask when Edit button is clicked', () => {
    const store = makeStore({
      viewTask: {
        taskId: 1,
        task: {
          id: 1,
          name: 'Test Task',
          description: '',
          status: 'TODO',
          insertedOn: '2024-01-01T00:00:00Z',
          updatedOn: '2024-01-01T00:00:00Z',
          checklistItems: [],
        },
        loading: false,
        error: null,
      },
    });
    const task = makeTask();
    const onEditTask = jest.fn();
    const { getByTestId } = render(
      <Provider store={store}>
        <TaskCard
          task={task}
          columnStatus={TaskStatus.TODO}
          onEditTask={onEditTask}
        />
      </Provider>,
    );
    const card = getByTestId(`task-card-${task.id}`);
    fireEvent.click(card);
    expect(getByTestId(`task-card-edit-${task.id}`)).not.toBeNull();
    fireEvent.click(getByTestId(`task-card-edit-${task.id}`));
    expect(onEditTask).toHaveBeenCalledWith(task.id);
  });
});
