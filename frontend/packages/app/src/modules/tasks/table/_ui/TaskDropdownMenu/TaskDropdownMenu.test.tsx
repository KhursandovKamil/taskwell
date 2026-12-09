import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { TaskDropdownMenu } from './TaskDropdownMenu';
import type { TaskListDTO } from '@modules/tasks/_types';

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
    onChangeStatus: jest.fn(),
    onEdit: jest.fn(),
    onDelete: jest.fn(),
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

  it('calls view, edit and delete with the task', () => {
    const { onView, onEdit, onDelete, t } = setup();
    fireEvent.click(screen.getByText('View'));
    fireEvent.click(screen.getByText('Edit'));
    fireEvent.click(screen.getByText('Delete'));
    expect(onView).toHaveBeenCalledWith(t);
    expect(onEdit).toHaveBeenCalledWith(t);
    expect(onDelete).toHaveBeenCalledWith(t);
  });

  it('offers Mark done for open tasks', () => {
    const { onChangeStatus, t } = setup('TODO');
    fireEvent.click(screen.getByText('Mark done'));
    expect(onChangeStatus).toHaveBeenCalledWith(t, 'DONE');
  });

  it('offers Reopen for done tasks', () => {
    const { onChangeStatus, t } = setup('DONE');
    fireEvent.click(screen.getByText('Reopen'));
    expect(onChangeStatus).toHaveBeenCalledWith(t, 'TODO');
  });
});
