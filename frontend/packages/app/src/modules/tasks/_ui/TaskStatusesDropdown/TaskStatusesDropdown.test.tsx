import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { TaskStatusesDropdown } from './TaskStatusesDropdown';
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
  Dropdown: Object.assign(({ children }: any) => <div>{children}</div>, {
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
  }),
}));

describe('TaskStatusesDropdown', () => {
  afterEach(cleanup);

  it('renders the current status in the toggle with test id and class', () => {
    render(
      <TaskStatusesDropdown
        status={TaskStatus.DONE}
        onStatusChange={jest.fn()}
        toggleTestId="toggle"
        toggleClassName="custom"
      />,
    );
    const toggle = screen.getByTestId('toggle');
    expect(toggle).toHaveTextContent('DONE');
    expect(toggle).toHaveClass('custom');
  });

  it('emits the status for each menu item in order', () => {
    const onStatusChange = jest.fn();
    render(
      <TaskStatusesDropdown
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
