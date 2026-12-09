import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { Pagination } from './Pagination';

jest.mock('@taskwell/ui', () => ({
  Button: ({ children, ...props }: any) => (
    <button {...props}>{children}</button>
  ),
  Icon: () => null,
}));

const setup = (
  props: Partial<React.ComponentProps<typeof Pagination>> = {},
) => {
  const onPageChange = jest.fn();
  const onSizeChange = jest.fn();
  render(
    <Pagination
      page={2}
      size={10}
      total={35}
      itemsLabel="tasks"
      onPageChange={onPageChange}
      onSizeChange={onSizeChange}
      {...props}
    />,
  );
  return { onPageChange, onSizeChange };
};

describe('Pagination', () => {
  afterEach(cleanup);

  it('shows range, total, label and page info', () => {
    setup();
    expect(screen.getByText(/Showing/).textContent).toBe(
      'Showing 11 to 20 of 35 tasks',
    );
    expect(screen.getByText('page 2 of 4')).toBeTruthy();
  });

  it('shows zero range and a single page for an empty list', () => {
    setup({ page: 1, total: 0 });
    expect(screen.getByText(/Showing/).textContent).toBe(
      'Showing 0 to 0 of 0 tasks',
    );
    expect(screen.getByText('page 1 of 1')).toBeTruthy();
  });

  it('navigates to previous and next pages', () => {
    const { onPageChange } = setup();
    fireEvent.click(screen.getByTestId('prev-page'));
    fireEvent.click(screen.getByTestId('next-page'));
    expect(onPageChange).toHaveBeenNthCalledWith(1, 1);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 3);
  });

  it('disables prev on first page and next on last page', () => {
    cleanup();
    setup({ page: 1 });
    expect(screen.getByTestId('prev-page')).toBeDisabled();
    cleanup();
    setup({ page: 4 });
    expect(screen.getByTestId('next-page')).toBeDisabled();
  });

  it('reports a valid size change and ignores an invalid one', () => {
    const { onSizeChange } = setup();
    const select = screen.getByTestId('page-size-select');
    const valid = (select as HTMLSelectElement).options[1].value;
    fireEvent.change(select, { target: { value: valid } });
    expect(onSizeChange).toHaveBeenCalledWith(Number(valid));
    onSizeChange.mockClear();
    fireEvent.change(select, { target: { value: '7' } });
    expect(onSizeChange).not.toHaveBeenCalled();
  });
});
