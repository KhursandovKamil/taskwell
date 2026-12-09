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
      Item: ({ children, onClick }: any) => (
        <button
          data-testid="item"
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
    onEditStart: jest.fn(),
    onEditLoaded: jest.fn(),
    onEditError: jest.fn(),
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

    it('alerts and does not notify when the update fails', async () => {
      const alertSpy = jest
        .spyOn(window, 'alert')
        .mockImplementation(() => undefined);
      (apiClient.put as jest.Mock).mockRejectedValue(new Error('boom'));
      const { onTaskChanged } = setup('TODO');
      fireEvent.click(screen.getByText('Mark done'));
      await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('boom'));
      expect(onTaskChanged).not.toHaveBeenCalled();
      alertSpy.mockRestore();
    });

    it('alerts with a fallback message when the error has none', async () => {
      const alertSpy = jest
        .spyOn(window, 'alert')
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
    it('does not load anything until Edit is clicked', () => {
      const { onEditStart } = setup();
      expect(onEditStart).not.toHaveBeenCalled();
      expect(apiClient.get).not.toHaveBeenCalled();
    });

    it('starts loading and reports the loaded task', async () => {
      const full = { id: 5, name: 'T', description: 'd', status: 'TODO' };
      (apiClient.get as jest.Mock).mockResolvedValue({ data: full });
      const { onEditStart, onEditLoaded, onEditError } = setup();
      fireEvent.click(screen.getByText('Edit'));
      expect(onEditStart).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(onEditLoaded).toHaveBeenCalledWith(full));
      expect(apiClient.get).toHaveBeenCalledWith('/api/tasks/5');
      expect(onEditError).not.toHaveBeenCalled();
    });

    it('reports the load error message', async () => {
      (apiClient.get as jest.Mock).mockRejectedValue(new Error('nope'));
      const { onEditError, onEditLoaded } = setup();
      fireEvent.click(screen.getByText('Edit'));
      await waitFor(() => expect(onEditError).toHaveBeenCalledWith('nope'));
      expect(onEditLoaded).not.toHaveBeenCalled();
    });

    it('uses a fallback message for non-Error rejections', async () => {
      (apiClient.get as jest.Mock).mockRejectedValue('x');
      const { onEditError } = setup();
      fireEvent.click(screen.getByText('Edit'));
      await waitFor(() =>
        expect(onEditError).toHaveBeenCalledWith('Failed to load task.'),
      );
    });
  });

  describe('delete', () => {
    it('requests deletion of the task without calling the API', () => {
      const { onDeleteRequest, t } = setup();
      fireEvent.click(screen.getByText('Delete'));
      expect(onDeleteRequest).toHaveBeenCalledWith(t);
      expect(apiClient.delete).not.toHaveBeenCalled();
    });
  });
});
