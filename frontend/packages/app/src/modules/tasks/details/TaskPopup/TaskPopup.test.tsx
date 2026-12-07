import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { TaskPopup } from './TaskPopup';
import type { TaskDTO } from '@modules/tasks/_types';

jest.mock('@api/client', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

jest.mock('@taskwell/ui', () => ({
  SidePopup: jest.fn(({ children, open, title, ...props }: any) =>
    open ? (
      <div
        data-testid="mock-side-popup"
        {...props}
      >
        {title}
        {children}
      </div>
    ) : null,
  ),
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

jest.mock('@modules/tasks/create/CreateTaskForm', () => ({
  CreateTaskForm: jest.fn(() => <div data-testid="mock-create-form" />),
}));

jest.mock('@modules/tasks/_ui/StatusBadge', () => ({
  StatusBadge: jest.fn(({ status }: { status: string }) => (
    <span data-testid="mock-status-badge">{status}</span>
  )),
}));

const makeTask = (overrides: Partial<TaskDTO> = {}): TaskDTO => ({
  id: 1,
  name: 'Test Task',
  description: 'A test task',
  status: 'TODO',
  insertedOn: '2024-01-01T00:00:00Z',
  updatedOn: '2024-01-01T00:00:00Z',
  checklistItems: [],
  ...overrides,
});

const makeStore = (overrides: any = {}) => {
  const state: any = {
    ...overrides,
  };
  return configureStore({ reducer: () => state } as any);
};

describe('TaskPopup', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders create mode with title', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <TaskPopup
          open
          onClose={() => {}}
          mode="create"
        />
      </Provider>,
    );
    expect(screen.getByText('Create task')).not.toBeNull();
    expect(screen.getByTestId('mock-create-form')).not.toBeNull();
  });

  it('renders view mode with title', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <TaskPopup
          open
          onClose={() => {}}
          mode="view"
          taskId={1}
        />
      </Provider>,
    );
    expect(screen.getByText('Task details')).not.toBeNull();
  });

  it('renders edit mode with title', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <TaskPopup
          open
          onClose={() => {}}
          mode="edit"
          task={makeTask()}
        />
      </Provider>,
    );
    expect(screen.getByText('Edit task')).not.toBeNull();
    expect(screen.getByTestId('mock-create-form')).not.toBeNull();
  });

  it('renders nothing when open is false', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <TaskPopup
          open={false}
          onClose={() => {}}
          mode="create"
        />
      </Provider>,
    );
    expect(screen.queryByTestId('mock-side-popup')).toBeNull();
  });

  it('renders task details in view mode when task is provided', () => {
    const store = makeStore();
    const task = makeTask();
    render(
      <Provider store={store}>
        <TaskPopup
          open
          onClose={() => {}}
          mode="view"
          taskId={1}
          task={task}
        />
      </Provider>,
    );
    expect(screen.getByText(task.name)).not.toBeNull();
    expect(screen.getByText(task.description)).not.toBeNull();
    expect(screen.getByTestId('mock-status-badge')).not.toBeNull();
  });

  it('shows loading state in view mode', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <TaskPopup
          open
          onClose={() => {}}
          mode="view"
          taskId={1}
          task={null}
          loading={true}
        />
      </Provider>,
    );
    expect(screen.getByText('Loading task details…')).not.toBeNull();
  });

  it('shows error in view mode', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <TaskPopup
          open
          onClose={() => {}}
          mode="view"
          taskId={1}
          task={null}
          loading={false}
          error="Failed to load"
        />
      </Provider>,
    );
    expect(screen.getByText('Failed to load')).not.toBeNull();
  });

  it('calls onClose when close button is clicked in view mode', () => {
    const onClose = jest.fn();
    const store = makeStore();
    const task = makeTask();
    render(
      <Provider store={store}>
        <TaskPopup
          open
          onClose={onClose}
          mode="view"
          taskId={1}
          task={task}
        />
      </Provider>,
    );
    const closeButtons = screen.getAllByText('Close');
    expect(closeButtons.length).toBeGreaterThan(0);
    fireEvent.click(closeButtons[0]);
    expect(onClose).toHaveBeenCalled();
  });
});
