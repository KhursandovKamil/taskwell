import {
  render,
  screen,
  fireEvent,
  cleanup,
  act,
  waitFor,
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { TaskPopup } from '@modules/tasks/details/TaskPopup';
import { apiClient } from '@api/client';
import { TaskRowModals } from './TaskRowModals';
import type { TaskRowModalsProps } from './TaskRowModals';

jest.mock('@api/client', () => ({
  apiClient: { get: jest.fn() },
}));

jest.mock('@modules/tasks/details/TaskPopup', () => ({
  TaskPopup: jest.fn(() => null),
}));

jest.mock('@taskwell/ui', () => ({
  Button: ({ children, ...props }: any) => (
    <button {...props}>{children}</button>
  ),
  Modal: Object.assign(
    ({ children, show }: any) => (show ? <div>{children}</div> : null),
    {
      Header: ({ children }: any) => <div>{children}</div>,
      Title: ({ children }: any) => <div>{children}</div>,
      Body: ({ children }: any) => <div>{children}</div>,
      Footer: ({ children }: any) => <div>{children}</div>,
    },
  ),
}));

const makeStore = (tasks: any = {}) =>
  configureStore({
    reducer: () => ({
      '@tasks/tasks': {
        items: [],
        total: 0,
        loading: false,
        error: null,
        selectedTask: null,
        taskLoading: false,
        taskError: null,
        ...tasks,
      },
    }),
  } as any);

const setup = (
  overrides: Partial<TaskRowModalsProps> = {},
  tasks: any = {},
) => {
  const props: TaskRowModalsProps = {
    viewOpen: false,
    viewTaskId: null,
    onViewClose: jest.fn(),
    editTaskId: null,
    onEditClose: jest.fn(),
    deleteConfirmOpen: false,
    deleteTaskId: null,
    onDeleteCancel: jest.fn(),
    onDeleteConfirm: jest.fn(),
    onRefetch: jest.fn(),
    ...overrides,
  };
  const tree = (p: TaskRowModalsProps) => (
    <Provider store={makeStore(tasks)}>
      <TaskRowModals {...p} />
    </Provider>
  );
  const { rerender } = render(tree(props));
  return {
    ...props,
    rerenderWith: (next: Partial<TaskRowModalsProps>) =>
      rerender(tree({ ...props, ...next })),
  };
};

const lastPopup = (mode: string) =>
  (TaskPopup as unknown as jest.Mock).mock.calls
    .map((c) => c[0])
    .filter((p) => p.mode === mode)
    .pop();

describe('TaskRowModals', () => {
  beforeEach(() => {
    (TaskPopup as unknown as jest.Mock).mockClear();
    (apiClient.get as jest.Mock).mockReset();
  });
  afterEach(cleanup);

  it('passes view state from the store to the view popup', () => {
    const selectedTask = { id: 3 } as any;
    const { onViewClose, onRefetch } = setup(
      { viewOpen: true, viewTaskId: 3 },
      { selectedTask, taskLoading: true, taskError: 'boom' },
    );
    expect(lastPopup('view')).toMatchObject({
      open: true,
      taskId: 3,
      task: selectedTask,
      loading: true,
      error: 'boom',
      onClose: onViewClose,
      onRefetch,
    });
  });

  it('keeps the edit popup closed initially', () => {
    setup();
    expect(lastPopup('edit')).toMatchObject({
      open: false,
      loading: false,
      error: null,
    });
  });

  it('fetches the task by id and opens the edit popup while loading', async () => {
    const full = { id: 1 } as any;
    let resolve!: (v: any) => void;
    (apiClient.get as jest.Mock).mockReturnValue(
      new Promise((r) => (resolve = r)),
    );
    setup({ editTaskId: 1 });
    expect(apiClient.get).toHaveBeenCalledWith('/api/tasks/1');
    expect(lastPopup('edit')).toMatchObject({ open: true, loading: true });
    await act(async () => resolve({ data: full }));
    expect(lastPopup('edit')).toMatchObject({
      open: true,
      task: full,
      loading: false,
      error: null,
    });
  });

  it('opens the edit popup with the error when loading fails', async () => {
    (apiClient.get as jest.Mock).mockRejectedValue(new Error('nope'));
    setup({ editTaskId: 1 });
    await waitFor(() =>
      expect(lastPopup('edit')).toMatchObject({
        open: true,
        loading: false,
        error: 'nope',
        task: undefined,
      }),
    );
  });

  it('uses a fallback message for non-Error rejections', async () => {
    (apiClient.get as jest.Mock).mockRejectedValue('x');
    setup({ editTaskId: 1 });
    await waitFor(() =>
      expect(lastPopup('edit').error).toBe('Failed to load task.'),
    );
  });

  it('resets the edit state when the edit id is cleared', async () => {
    (apiClient.get as jest.Mock).mockRejectedValue(new Error('nope'));
    const { rerenderWith } = setup({ editTaskId: 1 });
    await waitFor(() => expect(lastPopup('edit').error).toBe('nope'));
    rerenderWith({ editTaskId: null });
    expect(lastPopup('edit')).toMatchObject({
      open: false,
      loading: false,
      error: null,
    });
  });

  it('clears the previous error when a new edit starts', async () => {
    (apiClient.get as jest.Mock)
      .mockRejectedValueOnce(new Error('nope'))
      .mockReturnValueOnce(new Promise(() => undefined));
    const { rerenderWith } = setup({ editTaskId: 1 });
    await waitFor(() => expect(lastPopup('edit').error).toBe('nope'));
    rerenderWith({ editTaskId: 2 });
    expect(lastPopup('edit')).toMatchObject({ loading: true, error: null });
  });

  it('ignores a stale response after the edit id changes', async () => {
    let resolveFirst!: (v: any) => void;
    (apiClient.get as jest.Mock)
      .mockReturnValueOnce(new Promise((r) => (resolveFirst = r)))
      .mockReturnValueOnce(new Promise(() => undefined));
    const { rerenderWith } = setup({ editTaskId: 1 });
    rerenderWith({ editTaskId: 2 });
    await act(async () => resolveFirst({ data: { id: 1 } }));
    expect(lastPopup('edit')).toMatchObject({ loading: true });
    expect(lastPopup('edit').task).toBeUndefined();
  });

  it('forwards onEditClose and onRefetch to the edit popup', () => {
    const { onEditClose, onRefetch } = setup();
    expect(lastPopup('edit')).toMatchObject({
      onClose: onEditClose,
      onRefetch,
    });
  });

  it('hides the delete modal when closed', () => {
    setup();
    expect(screen.queryByText('Delete task')).toBeNull();
  });

  it('confirms and cancels deletion', () => {
    const { onDeleteConfirm, onDeleteCancel } = setup({
      deleteConfirmOpen: true,
      deleteTaskId: 9,
    });
    fireEvent.click(screen.getByText('Delete'));
    fireEvent.click(screen.getByText('Cancel'));
    expect(onDeleteConfirm).toHaveBeenCalledTimes(1);
    expect(onDeleteCancel).toHaveBeenCalledTimes(1);
  });

  it('disables confirm when there is no task id', () => {
    setup({ deleteConfirmOpen: true, deleteTaskId: null });
    expect(screen.getByText('Delete')).toBeDisabled();
  });
});
