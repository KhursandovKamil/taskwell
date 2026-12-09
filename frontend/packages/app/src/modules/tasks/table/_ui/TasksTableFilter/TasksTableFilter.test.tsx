import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { TasksTableFilter } from './TasksTableFilter';
import { TaskStatus, ALL_STATUS_FILTER } from '@modules/tasks/_types';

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

describe('TasksTableFilter', () => {
  afterEach(cleanup);

  it('renders the current status in the toggle', () => {
    render(
      <TasksTableFilter
        status={TaskStatus.DONE}
        onStatusChange={jest.fn()}
      />,
    );
    expect(screen.getByTestId('quick-filter-status')).toHaveTextContent('DONE');
  });

  it('emits the status for each menu item in order', () => {
    const onStatusChange = jest.fn();
    render(
      <TasksTableFilter
        status={ALL_STATUS_FILTER}
        onStatusChange={onStatusChange}
      />,
    );
    screen.getAllByTestId('item').forEach((item) => fireEvent.click(item));
    expect(onStatusChange.mock.calls.map((c) => c[0])).toEqual([
      'ALL',
      'TODO',
      'IN_PROGRESS',
      'DONE',
    ]);
  });
});
