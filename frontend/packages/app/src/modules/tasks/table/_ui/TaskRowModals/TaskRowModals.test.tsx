import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { TaskPopup } from '@modules/tasks/details/TaskPopup';
import { TaskRowModals } from './TaskRowModals';
import type { TaskRowModalsProps } from './TaskRowModals';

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

const setup = (overrides: Partial<TaskRowModalsProps> = {}) => {
  const props: TaskRowModalsProps = {
    viewOpen: false,
    viewTaskId: null,
    selectedTask: null,
    taskLoading: false,
    taskError: null,
    onViewClose: jest.fn(),
    deleteConfirmOpen: false,
    deleteTaskId: null,
    onDeleteCancel: jest.fn(),
    onDeleteConfirm: jest.fn(),
    editTask: null,
    editLoading: false,
    editError: null,
    onEditClose: jest.fn(),
    onRefetch: jest.fn(),
    ...overrides,
  };
  render(<TaskRowModals {...props} />);
  return props;
};

const popupProps = (mode: string) =>
  (TaskPopup as unknown as jest.Mock).mock.calls
    .map((c) => c[0])
    .find((p) => p.mode === mode);

describe('TaskRowModals', () => {
  beforeEach(() => (TaskPopup as unknown as jest.Mock).mockClear());
  afterEach(cleanup);

  it('passes view state to the view popup', () => {
    const { onViewClose, onRefetch } = setup({
      viewOpen: true,
      viewTaskId: 3,
      taskLoading: true,
      taskError: 'boom',
    });
    const p = popupProps('view');
    expect(p).toMatchObject({
      open: true,
      taskId: 3,
      loading: true,
      error: 'boom',
      onClose: onViewClose,
      onRefetch,
    });
  });

  it('opens the edit popup only when an edit task exists', () => {
    setup();
    expect(popupProps('edit').open).toBe(false);
    (TaskPopup as unknown as jest.Mock).mockClear();
    const editTask = { id: 1 } as any;
    setup({ editTask, editError: 'e', editLoading: true });
    const p = (TaskPopup as unknown as jest.Mock).mock.calls
      .map((c) => c[0])
      .filter((x) => x.mode === 'edit')
      .pop();
    expect(p).toMatchObject({
      open: true,
      task: editTask,
      error: 'e',
      loading: true,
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
