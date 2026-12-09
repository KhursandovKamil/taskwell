import { render, fireEvent, cleanup, screen } from '@testing-library/react';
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

jest.mock('@taskwell/ui', () => {
  const Modal: any = ({ children }: { children: any }) => (
    <div data-testid="mock-modal">{children}</div>
  );
  Modal.Header = ({ children }: any) => <div>{children}</div>;
  Modal.Title = ({ children }: any) => <div>{children}</div>;
  Modal.Body = ({ children }: any) => <div>{children}</div>;
  Modal.Footer = ({ children }: any) => <div>{children}</div>;
  return {
    Modal,
    Icon: ({ name }: { name: string }) => <svg data-testid={`icon-${name}`} />,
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
  };
});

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
    '@tasks/board': {
      drag: {
        draggingTaskId: null,
        dragSourceStatus: null,
        dragTargetStatus: null,
      },
      deletion: { deleteLoading: false, deleteTaskId: null, error: null },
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

  it('renders delete button', () => {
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
    expect(getByTestId(`task-card-delete-${task.id}`)).not.toBeNull();
  });

  it('renders delete as an outline sm button with trash icon and accessible label', () => {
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
    const button = getByTestId(`task-card-delete-${task.id}`);
    const { Button } = jest.requireMock('@taskwell/ui');
    expect(Button).toHaveBeenCalledWith(
      expect.objectContaining({
        variant: 'outline',
        size: 'sm',
        'data-testid': `task-card-delete-${task.id}`,
      }),
      undefined,
    );
    expect(button.getAttribute('aria-label')).toBe(`Delete ${task.name}`);
    expect(button.querySelector('[data-testid="icon-trash"]')).not.toBeNull();
    expect(button.className).toContain('!text-[var(--ts-color-danger)]');
    expect(button.className).toContain('!border-[var(--ts-color-danger)]');
    expect(button.className).toContain('hover:!bg-[var(--ts-color-danger)]/10');
  });

  it('pulses the delete button only for the task being deleted', () => {
    const task = makeTask();
    const store = makeStore({
      deletion: { deleteLoading: true, deleteTaskId: task.id, error: null },
    });
    const { getByTestId } = render(
      <Provider store={store}>
        <TaskCard
          task={task}
          columnStatus={TaskStatus.TODO}
        />
      </Provider>,
    );
    expect(getByTestId(`task-card-delete-${task.id}`).className).toContain(
      'animate-pulse',
    );
  });

  it('disables delete button while any deletion is in progress', () => {
    const store = makeStore({
      deletion: { deleteLoading: true, deleteTaskId: 99, error: null },
    });
    const task = makeTask();
    const { getByTestId } = render(
      <Provider store={store}>
        <TaskCard
          task={task}
          columnStatus={TaskStatus.TODO}
        />
      </Provider>,
    );
    expect(
      (getByTestId(`task-card-delete-${task.id}`) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it('does not open the card when confirm modal buttons are clicked', () => {
    const store = makeStore();
    const dispatchSpy = jest.spyOn(store, 'dispatch');
    const task = makeTask();
    const { getByTestId, queryByTestId } = render(
      <Provider store={store}>
        <TaskCard
          task={task}
          columnStatus={TaskStatus.TODO}
        />
      </Provider>,
    );
    fireEvent.click(getByTestId(`task-card-delete-${task.id}`));
    expect(queryByTestId('mock-modal')).not.toBeNull();
    fireEvent.click(screen.getByText('Cancel'));
    expect(dispatchSpy).not.toHaveBeenCalled();
    expect(queryByTestId('mock-modal')).toBeNull();

    fireEvent.click(getByTestId(`task-card-delete-${task.id}`));
    const confirm = screen.getByText('Delete');
    expect(confirm.className).toContain('!text-[var(--ts-color-danger)]');
    expect(confirm.className).toContain('!border-[var(--ts-color-danger)]');
    expect(confirm.className).toContain(
      'hover:!bg-[var(--ts-color-danger)]/10',
    );
    expect(confirm.className).toContain('hover:!text-[var(--ts-color-danger)]');
    fireEvent.click(confirm);
    expect(dispatchSpy).toHaveBeenCalledTimes(1);
    expect(dispatchSpy.mock.calls[0][0]).toMatchObject({
      type: expect.stringContaining('deleteTask'),
    });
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
