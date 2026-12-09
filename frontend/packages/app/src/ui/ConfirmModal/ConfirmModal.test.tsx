import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ConfirmModal } from './ConfirmModal';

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

afterEach(cleanup);

const setup = (overrides = {}) => {
  const onCancel = jest.fn();
  const onConfirm = jest.fn();
  render(
    <ConfirmModal
      show
      title="Delete thing"
      message="Sure?"
      onCancel={onCancel}
      onConfirm={onConfirm}
      {...overrides}
    />,
  );
  return { onCancel, onConfirm };
};

describe('ConfirmModal', () => {
  it('renders nothing when hidden', () => {
    setup({ show: false });
    expect(screen.queryByText('Delete thing')).toBeNull();
  });

  it('renders title and message', () => {
    setup();
    expect(screen.getByText('Delete thing')).toBeInTheDocument();
    expect(screen.getByText('Sure?')).toBeInTheDocument();
  });

  it('calls onConfirm and onCancel', () => {
    const { onCancel, onConfirm } = setup();
    fireEvent.click(screen.getByText('Delete'));
    fireEvent.click(screen.getByText('Cancel'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('disables confirm when confirmDisabled', () => {
    setup({ confirmDisabled: true });
    expect(screen.getByText('Delete')).toBeDisabled();
  });

  it('styles the confirm button with the danger token', () => {
    render(
      <ConfirmModal
        show
        title="Delete thing"
        message="Sure?"
        onCancel={jest.fn()}
        onConfirm={jest.fn()}
      />,
    );
    const button = screen.getByText('Delete');
    expect(button.className).toContain('!text-[var(--ts-color-danger)]');
    expect(button.className).toContain('!border-[var(--ts-color-danger)]');
    expect(button.className).toContain('hover:!bg-[var(--ts-color-danger)]/10');
    expect(button.className).toContain('hover:!text-[var(--ts-color-danger)]');
  });
});
