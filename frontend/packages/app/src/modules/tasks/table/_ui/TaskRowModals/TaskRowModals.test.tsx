import { createRef } from 'react';
import {
  render,
  screen,
  fireEvent,
  cleanup,
  act,
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { TaskPopup } from '@modules/tasks/details/TaskPopup';
import { TaskRowModals } from './TaskRowModals';
import type { TaskRowModalsHandle, TaskRowModalsProps } from './TaskRowModals';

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
    deleteConfirmOpen: false,
    deleteTaskId: null,
    onDeleteCancel: jest.fn(),
    onDeleteConfirm: jest.fn(),
    onRefetch: jest.fn(),
    ...overrides,
  };
  const ref = createRef<TaskRowModalsHandle>();
  render(
    <Provider store={makeStore(tasks)}>
      <TaskRowModals
        ref={ref}
        {...props}
      />
    </Provider>,
  );
  return { ...props, ref };
};

const lastPopup = (mode: string) =>
  (TaskPopup as unknown as jest.Mock).mock.calls
    .map((c) => c[0])
    .filter((p) => p.mode === mode)
    .pop();

describe('TaskRowModals', () => {
  beforeEach(() => (TaskPopup as unknown as jest.Mock).mockClear());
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

  it('tracks edit loading, loaded task and close', () => {
    const { ref } = setup();
    act(() => ref.current!.startEdit());
    expect(lastPopup('edit')).toMatchObject({ open: false, loading: true });
    const editTask = { id: 1 } as any;
    act(() => ref.current!.finishEditLoad(editTask));
    expect(lastPopup('edit')).toMatchObject({
      open: true,
      task: editTask,
      loading: false,
    });
    act(() => lastPopup('edit').onClose());
    expect(lastPopup('edit')).toMatchObject({
      open: false,
      loading: false,
      error: null,
    });
  });

  it('exposes edit load errors and clears them on the next start', () => {
    const { ref } = setup();
    act(() => ref.current!.failEditLoad('nope'));
    expect(lastPopup('edit')).toMatchObject({
      open: false,
      loading: false,
      error: 'nope',
    });
    act(() => ref.current!.startEdit());
    expect(lastPopup('edit')).toMatchObject({ loading: true, error: null });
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
