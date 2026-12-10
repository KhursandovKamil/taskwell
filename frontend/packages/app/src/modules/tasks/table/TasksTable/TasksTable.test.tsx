import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
  within,
  act,
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { TasksTable } from './TasksTable';
import { apiClient } from '@api/client';
import { TaskPopup } from '@modules/tasks/details/TaskPopup';
import { tasksSlice } from '@modules/tasks/_slices';
import { queueSlice } from '@modules/queue/_slices';
import type { RootState } from '@store/store';
import type { TaskListDTO } from '@modules/tasks/board/_types';

jest.mock('@api/client', () => ({
  apiClient: { get: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

jest.mock('@modules/tasks/details/TaskPopup', () => ({
  TaskPopup: jest.fn(() => null),
}));

jest.mock('@modules/tasks/_ui/StatusBadge', () => ({
  StatusBadge: jest.fn(({ status }: { status: string }) => (
    <span data-testid="mock-status-badge">{status}</span>
  )),
}));

jest.mock('@taskwell/ui', () => ({
  Button: jest.fn(({ children, onClick, ...props }: any) => (
    <button
      data-testid="mock-button"
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  )),
  Header: jest.fn(({ children }: any) => (
    <div data-testid="mock-header">{children}</div>
  )),
  DatePicker: jest.fn(({ ...props }: any) => (
    <input
      data-testid="mock-datepicker"
      {...props}
    />
  )),
  Dropdown: Object.assign(
    jest.fn(({ children, show, onToggle, ...props }: any) => (
      <div
        data-testid="mock-dropdown"
        data-show={show === undefined ? undefined : String(show)}
        {...props}
      >
        {onToggle && (
          <button
            data-testid="mock-dropdown-trigger"
            onClick={() => onToggle(!show)}
          />
        )}
        {children}
      </div>
    )),
    {
      Toggle: jest.fn(({ children, ...props }: any) => (
        <button
          data-testid="mock-dropdown-toggle"
          {...props}
        >
          {children}
        </button>
      )),
      Menu: jest.fn(({ children }: any) => (
        <div data-testid="mock-dropdown-menu">{children}</div>
      )),
      Item: jest.fn(({ children, onClick, ...props }: any) => (
        <button
          data-testid="mock-dropdown-item"
          onClick={onClick}
          {...props}
        >
          {children}
        </button>
      )),
    },
  ),
  Icon: jest.fn(({ children, ...props }: any) => (
    <i
      data-testid="mock-icon"
      {...props}
    >
      {children}
    </i>
  )),
  InputText: jest.fn(({ ...props }: any) => (
    <input
      data-testid="mock-inputtext"
      {...props}
    />
  )),
  Modal: Object.assign(
    jest.fn(({ children, ...props }: any) => (
      <div
        data-testid="mock-modal"
        {...props}
      >
        {children}
      </div>
    )),
    {
      Header: jest.fn(({ children }: any) => (
        <div data-testid="mock-modal-header">{children}</div>
      )),
      Title: jest.fn(({ children }: any) => (
        <div data-testid="mock-modal-title">{children}</div>
      )),
      Body: jest.fn(({ children }: any) => (
        <div data-testid="mock-modal-body">{children}</div>
      )),
      Footer: jest.fn(({ children }: any) => (
        <div data-testid="mock-modal-footer">{children}</div>
      )),
    },
  ),
  Table: jest.fn(({ children }: any) => (
    <table data-testid="mock-table">{children}</table>
  )),
}));

const makeTask = (overrides: Partial<TaskListDTO> = {}): TaskListDTO => ({
  id: 1,
  name: 'Test Task',
  description: '',
  status: 'TODO',
  insertedOn: '2024-01-01T00:00:00Z',
  updatedOn: '2024-01-01T00:00:00Z',
  ...overrides,
});

const makeStore = (overrides: any = {}) => {
  const state: Partial<RootState> = {
    '@tasks/tasks': {
      items: [makeTask(), makeTask({ id: 2, name: 'Second Task' })],
      total: 2,
      loading: false,
      error: null,
      selectedTask: null,
      taskLoading: false,
      taskError: null,
      ...overrides,
    },
    '@queue/queue': queueSlice.getInitialState(),
  };
  return configureStore({ reducer: () => state } as any);
};

describe('TasksTable', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders the table header with task list title', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <TasksTable />
      </Provider>,
    );
    expect(screen.getByText('Tasks')).not.toBeNull();
  });

  it('renders task rows with names', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <TasksTable />
      </Provider>,
    );
    expect(screen.getByText('Test Task')).not.toBeNull();
    expect(screen.getByText('Second Task')).not.toBeNull();
  });

  it('renders row action menus with fixed positioning so a single row does not clip them', () => {
    const store = makeStore({ items: [makeTask()], total: 1 });
    render(
      <Provider store={store}>
        <TasksTable />
      </Provider>,
    );

    const { Dropdown } = jest.requireMock('@taskwell/ui');
    const rowMenuCalls = (Dropdown.Menu as jest.Mock).mock.calls.filter(
      ([props]) => props.popperConfig?.strategy === 'fixed',
    );

    expect(rowMenuCalls.length).toBeGreaterThan(0);
  });

  it('mounts row action menus eagerly so the first open is positioned like later opens', () => {
    const store = makeStore({ items: [makeTask()], total: 1 });
    render(
      <Provider store={store}>
        <TasksTable />
      </Provider>,
    );

    const { Dropdown } = jest.requireMock('@taskwell/ui');
    const rowMenuCalls = (Dropdown.Menu as jest.Mock).mock.calls.filter(
      ([props]) => props.popperConfig?.strategy === 'fixed',
    );

    expect(rowMenuCalls.length).toBeGreaterThan(0);
    rowMenuCalls.forEach(([props]) => expect(props.renderOnMount).toBe(true));
  });

  it('keeps at most one row action menu open at a time', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <TasksTable />
      </Provider>,
    );

    const rowMenus = () =>
      [1, 2].map((id) =>
        within(screen.getByTestId(`task-row-${id}`))
          .getByTestId('mock-dropdown')
          .getAttribute('data-show'),
      );
    const trigger = (id: number) =>
      within(screen.getByTestId(`task-row-${id}`)).getByTestId(
        'mock-dropdown-trigger',
      );

    expect(rowMenus()).toEqual(['false', 'false']);

    fireEvent.click(trigger(1));
    expect(rowMenus()).toEqual(['true', 'false']);

    fireEvent.click(trigger(2));
    expect(rowMenus()).toEqual(['false', 'true']);

    fireEvent.click(trigger(2));
    expect(rowMenus()).toEqual(['false', 'false']);
  });

  it('does not open a context menu on row right-click', () => {
    const store = makeStore({ items: [makeTask()], total: 1 });
    render(
      <Provider store={store}>
        <TasksTable />
      </Provider>,
    );
    fireEvent.contextMenu(screen.getByTestId('task-row-1'));
    expect(screen.queryByTestId('mock-context-menu')).toBeNull();
  });

  it('shows loading state when loading and no items', () => {
    const store = makeStore({ items: [], loading: true });
    render(
      <Provider store={store}>
        <TasksTable />
      </Provider>,
    );
    expect(screen.getByText('Loading tasks…')).not.toBeNull();
  });

  it('shows "No tasks found" when empty and not loading', () => {
    const store = makeStore({ items: [], loading: false, total: 0 });
    render(
      <Provider store={store}>
        <TasksTable />
      </Provider>,
    );
    expect(screen.getByText('No tasks found')).not.toBeNull();
  });

  it('shows error message when error is set', () => {
    const store = makeStore({
      items: [],
      loading: false,
      error: 'Failed to load',
    });
    render(
      <Provider store={store}>
        <TasksTable />
      </Provider>,
    );
    expect(screen.getByTestId('tasks-error')).not.toBeNull();
    expect(screen.getByText('Failed to load')).not.toBeNull();
  });

  it('filters by name when typing in the quick filter input', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <TasksTable />
      </Provider>,
    );
    const nameInput = screen.getByTestId('quick-filter-name');
    fireEvent.change(nameInput, { target: { value: 'Second' } });
    expect((nameInput as HTMLInputElement).value).toBe('Second');
  });

  it('changes page size when selecting from dropdown', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <TasksTable />
      </Provider>,
    );
    const select = screen.getByTestId('page-size-select');
    fireEvent.change(select, { target: { value: '50' } });
    expect((select as HTMLSelectElement).value).toBe('50');
  });

  it('navigates to next page when clicking Next button', () => {
    const store = makeStore({ total: 100 });
    render(
      <Provider store={store}>
        <TasksTable />
      </Provider>,
    );
    const nextButton = screen.getByTestId('next-page');
    expect((nextButton as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(nextButton);
  });

  describe('row actions status change', () => {
    const openMenu = (status: string) => {
      const store = makeStore({ items: [makeTask({ status })], total: 1 });
      render(
        <Provider store={store}>
          <TasksTable />
        </Provider>,
      );
    };

    it('sets status to DONE when marking a non-done task as done', async () => {
      (apiClient.put as jest.Mock).mockResolvedValue({});
      openMenu('TODO');
      fireEvent.click(
        within(screen.getByTestId('task-row-1')).getByText('Mark done'),
      );
      await waitFor(() =>
        expect(apiClient.put).toHaveBeenCalledWith('/api/tasks/1', {
          name: 'Test Task',
          description: '',
          status: 'DONE',
        }),
      );
    });

    it('sets status to TODO when reopening a done task', async () => {
      (apiClient.put as jest.Mock).mockResolvedValue({});
      openMenu('DONE');
      fireEvent.click(
        within(screen.getByTestId('task-row-1')).getByText('Reopen'),
      );
      await waitFor(() =>
        expect(apiClient.put).toHaveBeenCalledWith('/api/tasks/1', {
          name: 'Test Task',
          description: '',
          status: 'TODO',
        }),
      );
    });

    it('logs the error message when the update fails', async () => {
      const alertSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      (apiClient.put as jest.Mock).mockRejectedValue(new Error('boom'));
      openMenu('TODO');
      fireEvent.click(
        within(screen.getByTestId('task-row-1')).getByText('Mark done'),
      );
      await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('boom'));
      alertSpy.mockRestore();
    });
  });

  describe('row actions delete and edit', () => {
    const renderWithTask = () => {
      const store = makeStore({ items: [makeTask()], total: 1 });
      render(
        <Provider store={store}>
          <TasksTable />
        </Provider>,
      );
    };

    const editPopupProps = () =>
      (TaskPopup as unknown as jest.Mock).mock.calls
        .map((c) => c[0])
        .filter((p) => p.mode === 'edit')
        .pop();

    const confirmDeleteButton = () =>
      screen
        .getAllByText('Delete')
        .find((el) => !el.closest('[data-testid="tasks-table"]'))!;

    it('opens the confirm modal from the row menu and deletes on confirm', async () => {
      (apiClient.delete as jest.Mock).mockResolvedValue({});
      renderWithTask();
      fireEvent.click(
        within(screen.getByTestId('task-row-1')).getByText('Delete'),
      );
      expect(apiClient.delete).not.toHaveBeenCalled();
      fireEvent.click(confirmDeleteButton());
      await waitFor(() =>
        expect(apiClient.delete).toHaveBeenCalledWith('/api/tasks/1'),
      );
    });

    it('logs when deletion fails', async () => {
      const alertSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      (apiClient.delete as jest.Mock).mockRejectedValue(new Error('denied'));
      renderWithTask();
      fireEvent.click(
        within(screen.getByTestId('task-row-1')).getByText('Delete'),
      );
      fireEvent.click(confirmDeleteButton());
      await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('denied'));
      alertSpy.mockRestore();
    });

    it('loads the task from the API and opens the edit popup', async () => {
      const full = makeTask();
      (apiClient.get as jest.Mock).mockResolvedValue({ data: full });
      renderWithTask();
      fireEvent.click(
        within(screen.getByTestId('task-row-1')).getByText('Edit'),
      );
      await waitFor(() =>
        expect(editPopupProps()).toMatchObject({ open: true, task: full }),
      );
      expect(apiClient.get).toHaveBeenCalledWith('/api/tasks/1');
    });

    it('opens the edit popup with the load error', async () => {
      (apiClient.get as jest.Mock).mockRejectedValue(new Error('nope'));
      renderWithTask();
      fireEvent.click(
        within(screen.getByTestId('task-row-1')).getByText('Edit'),
      );
      await waitFor(() =>
        expect(editPopupProps()).toMatchObject({ open: true, error: 'nope' }),
      );
    });

    it('keeps the edit popup open when a refetch replaces the rows', async () => {
      const initial = {
        items: [makeTask()],
        total: 1,
        loading: false,
        error: null,
        selectedTask: null,
        taskLoading: false,
        taskError: null,
      };
      let fetches = 0;
      const store = configureStore({
        reducer: (
          state: any = {
            '@tasks/tasks': initial,
            '@queue/queue': queueSlice.getInitialState(),
          },
          action: any,
        ) => {
          if (action.type !== tasksSlice.actions.fetchTasks.type) {
            return state;
          }
          fetches += 1;
          return fetches > 1
            ? {
                ...state,
                '@tasks/tasks': { ...state['@tasks/tasks'], loading: true },
              }
            : state;
        },
      } as any);
      (apiClient.get as jest.Mock).mockResolvedValue({ data: makeTask() });
      render(
        <Provider store={store}>
          <TasksTable />
        </Provider>,
      );
      fireEvent.click(
        within(screen.getByTestId('task-row-1')).getByText('Edit'),
      );
      await waitFor(() => expect(editPopupProps().open).toBe(true));

      act(() => editPopupProps().onRefetch());

      expect(screen.queryByTestId('task-row-1')).toBeNull();
      expect(editPopupProps().open).toBe(true);
    });

    it('closes the edit popup', async () => {
      (apiClient.get as jest.Mock).mockResolvedValue({ data: makeTask() });
      renderWithTask();
      fireEvent.click(
        within(screen.getByTestId('task-row-1')).getByText('Edit'),
      );
      await waitFor(() => expect(editPopupProps().open).toBe(true));
      act(() => editPopupProps().onClose());
      expect(editPopupProps()).toMatchObject({ open: false, error: null });
    });

    it('resets the edit error when the popup is closed', async () => {
      (apiClient.get as jest.Mock).mockRejectedValue(new Error('nope'));
      renderWithTask();
      fireEvent.click(
        within(screen.getByTestId('task-row-1')).getByText('Edit'),
      );
      await waitFor(() => expect(editPopupProps().error).toBe('nope'));
      act(() => editPopupProps().onClose());
      expect(editPopupProps()).toMatchObject({
        open: false,
        loading: false,
        error: null,
      });
    });

    it('refetches the list from the edit popup', async () => {
      (apiClient.get as jest.Mock).mockResolvedValue({ data: makeTask() });
      const store = makeStore({ items: [makeTask()], total: 1 });
      const dispatchSpy = jest.spyOn(store, 'dispatch');
      render(
        <Provider store={store}>
          <TasksTable />
        </Provider>,
      );
      fireEvent.click(
        within(screen.getByTestId('task-row-1')).getByText('Edit'),
      );
      await waitFor(() => expect(editPopupProps().open).toBe(true));
      dispatchSpy.mockClear();
      act(() => editPopupProps().onRefetch());
      expect(dispatchSpy).toHaveBeenCalledWith(
        expect.objectContaining({ type: tasksSlice.actions.fetchTasks.type }),
      );
    });
  });
});
