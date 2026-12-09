import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { TasksTableFilterModal } from './TasksTableFilterModal';
import { TaskStatus } from '@modules/tasks/_types';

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

const draft = {
  name: 'abc',
  status: TaskStatus.TODO,
  insertedOn: '2024-01-01',
};

const setup = (show = true) => {
  const handlers = {
    onHide: jest.fn(),
    onDraftChange: jest.fn(),
    onClear: jest.fn(),
    onApply: jest.fn(),
  };
  render(
    <TasksTableFilterModal
      show={show}
      draft={draft}
      {...handlers}
    />,
  );
  return handlers;
};

describe('TasksTableFilterModal', () => {
  afterEach(cleanup);

  it('renders nothing when hidden', () => {
    setup(false);
    expect(screen.queryByTestId('filter-name')).toBeNull();
  });

  it('shows draft values', () => {
    setup();
    expect(screen.getByTestId('filter-name')).toHaveValue('abc');
    expect(screen.getByTestId('filter-created-on')).toHaveValue('2024-01-01');
    expect(screen.getByTestId('filter-status')).toHaveTextContent('TODO');
  });

  it('reports name and date changes', () => {
    const { onDraftChange } = setup();
    fireEvent.change(screen.getByTestId('filter-name'), {
      target: { value: 'x' },
    });
    fireEvent.change(screen.getByTestId('filter-created-on'), {
      target: { value: '2024-02-02' },
    });
    expect(onDraftChange).toHaveBeenCalledWith('name', 'x');
    expect(onDraftChange).toHaveBeenCalledWith('insertedOn', '2024-02-02');
  });

  it('reports status selection', () => {
    const { onDraftChange } = setup();
    fireEvent.click(screen.getAllByTestId('item')[3]);
    expect(onDraftChange).toHaveBeenCalledWith('status', 'DONE');
  });

  it('calls clear and apply handlers', () => {
    const { onClear, onApply } = setup();
    fireEvent.click(screen.getByTestId('clear-filters'));
    fireEvent.click(screen.getByTestId('apply-filters'));
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(onApply).toHaveBeenCalledTimes(1);
  });
});
