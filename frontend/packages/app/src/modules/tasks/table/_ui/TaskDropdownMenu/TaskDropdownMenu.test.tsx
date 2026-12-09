import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from '@testing-library/react';
import { apiClient } from '@api/client';
import { TaskDropdownMenu } from './TaskDropdownMenu';
import type { TaskListDTO } from '@modules/tasks/_types';

jest.mock('@api/client', () => ({
  apiClient: { get: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

jest.mock('@modules/tasks/_ui/StatusBadge', () => ({
  StatusBadge: ({ status }: { status: string }) => (
    <span data-testid="badge">{status}</span>
  ),
}));

jest.mock('@taskwell/ui', () => ({
  Button: ({ children, ...props }: any) => (
    <button {...props}>{children}</button>
  ),
  Icon: () => null,
  InputText: (props: any) => <input {...props} />,
  DatePicker: (props: any) => <input {...props} />,
  Dropdown: Object.assign(
    ({ children, show, onToggle }: any) => (
      <div data-show={String(show)}>
        <button
          data-testid="toggle-menu"
          onClick={() => onToggle?.(!show)}
        />
        {children}
      </div>
    ),
    {
      Toggle: ({ children, as, variant, ...props }: any) => (
        <button {...props}>{children}</button>
      ),
      Menu: ({ children }: any) => <div>{children}</div>,
      Item: ({ children, onClick, className }: any) => (
        <button
          data-testid="item"
          className={className}
          onClick={onClick}
        >
          {children}
        </button>
      ),
    },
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

const task = (status: string) =>
  ({ id: 5, name: 'T', description: 'd', status }) as unknown as TaskListDTO;

const setup = (status = 'TODO', show = false) => {
  const h = {
    onToggle: jest.fn(),
    onView: jest.fn(),
    onTaskChanged: jest.fn(),
    onEdit: jest.fn(),
    onDeleteRequest: jest.fn(),
  };
  const t = task(status);
  render(
    <TaskDropdownMenu
      task={t}
      show={show}
      {...h}
    />,
  );
  return { ...h, t };
};

describe('TaskDropdownMenu', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  afterEach(cleanup);

  it('labels the toggle with the task name', () => {
    setup();
    expect(screen.getByLabelText('Actions for T')).toBeTruthy();
  });

  it('forwards toggle events', () => {
    const { onToggle } = setup('TODO', false);
    fireEvent.click(screen.getByTestId('toggle-menu'));
    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it('calls view with the task', () => {
    const { onView, t } = setup();
    fireEvent.click(screen.getByText('View'));
    expect(onView).toHaveBeenCalledWith(t);
  });

  describe('status change', () => {
    it('puts DONE and notifies when marking an open task done', async () => {
      (apiClient.put as jest.Mock).mockResolvedValue({});
      const { onTaskChanged } = setup('TODO');
      fireEvent.click(screen.getByText('Mark done'));
      await waitFor(() => expect(onTaskChanged).toHaveBeenCalledTimes(1));
      expect(apiClient.put).toHaveBeenCalledWith('/api/tasks/5', {
        name: 'T',
        description: 'd',
        status: 'DONE',
      });
    });

    it('puts TODO and notifies when reopening a done task', async () => {
      (apiClient.put as jest.Mock).mockResolvedValue({});
      const { onTaskChanged } = setup('DONE');
      fireEvent.click(screen.getByText('Reopen'));
      await waitFor(() => expect(onTaskChanged).toHaveBeenCalledTimes(1));
      expect(apiClient.put).toHaveBeenCalledWith('/api/tasks/5', {
        name: 'T',
        description: 'd',
        status: 'TODO',
      });
    });

    it('logs and does not notify when the update fails', async () => {
      const alertSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      (apiClient.put as jest.Mock).mockRejectedValue(new Error('boom'));
      const { onTaskChanged } = setup('TODO');
      fireEvent.click(screen.getByText('Mark done'));
      await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('boom'));
      expect(onTaskChanged).not.toHaveBeenCalled();
      alertSpy.mockRestore();
    });

    it('logs a fallback message when the error has none', async () => {
      const alertSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      (apiClient.put as jest.Mock).mockRejectedValue({});
      setup('TODO');
      fireEvent.click(screen.getByText('Mark done'));
      await waitFor(() =>
        expect(alertSpy).toHaveBeenCalledWith(
          'Failed to update the task status.',
        ),
      );
      alertSpy.mockRestore();
    });
  });

  describe('edit', () => {
    it('does not request edit until Edit is clicked', () => {
      const { onEdit } = setup();
      expect(onEdit).not.toHaveBeenCalled();
    });

    it('requests edit of the task without calling the API', () => {
      const { onEdit, t } = setup();
      fireEvent.click(screen.getByText('Edit'));
      expect(onEdit).toHaveBeenCalledWith(t);
      expect(apiClient.get).not.toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('styles the delete item with the danger token', () => {
      setup();
      const item = screen.getByText('Delete').closest('button')!;
      expect(item.className).toContain('!text-[var(--ts-color-danger)]');
      expect(item.className).toContain('hover:!bg-[var(--ts-color-danger)]/10');
      expect(item.className).toContain('focus:!bg-[var(--ts-color-danger)]/10');
      expect(item.className).toContain('focus:!text-[var(--ts-color-danger)]');
      expect(item.className).toContain(
        'active:!bg-[var(--ts-color-danger)]/10',
      );
      expect(item.className).toContain('active:!text-[var(--ts-color-danger)]');
    });

    it('requests deletion of the task without calling the API', () => {
      const { onDeleteRequest, t } = setup();
      fireEvent.click(screen.getByText('Delete'));
      expect(onDeleteRequest).toHaveBeenCalledWith(t);
      expect(apiClient.delete).not.toHaveBeenCalled();
    });
  });
});
