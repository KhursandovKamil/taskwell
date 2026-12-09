import { Button, Icon } from '@taskwell/ui';
import { PAGE_SIZE_OPTIONS } from '@consts/pagination';

export interface PaginationProps {
  page: number;
  size: number;
  total: number;
  itemsLabel: string;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
  className?: string;
}

export const Pagination = ({
  page,
  size,
  total,
  itemsLabel,
  onPageChange,
  onSizeChange,
  className = '',
}: PaginationProps) => {
  const totalPages = Math.ceil(total / size) || 1;
  const startIndex = total === 0 ? 0 : (page - 1) * size + 1;
  const endIndex = Math.min(page * size, total);

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 ${className}`.trim()}
    >
      <div className="text-sm text-[var(--ts-color-text-muted)]">
        Showing <b>{startIndex}</b> to <b>{endIndex}</b> of <b>{total}</b>{' '}
        {itemsLabel}
      </div>
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          data-testid="prev-page"
          disabled={page === 1}
          onClick={() => onPageChange(page - 1)}
        >
          <Icon
            name="chevron-left"
            size={13}
            className="mr-1"
            aria-hidden="true"
          />
          Prev
        </Button>
        <select
          data-testid="page-size-select"
          value={size}
          onChange={(event) => {
            const nextSize = Number(event.target.value);
            if (PAGE_SIZE_OPTIONS.includes(nextSize)) {
              onSizeChange(nextSize);
            }
          }}
          className="form-select w-[90px]"
        >
          {PAGE_SIZE_OPTIONS.map((optionSize) => (
            <option
              key={optionSize}
              value={optionSize}
            >
              {optionSize}
            </option>
          ))}
        </select>
        <span className="text-sm text-[var(--ts-color-text-muted)]">
          page {page} of {totalPages}
        </span>
        <Button
          variant="outline"
          data-testid="next-page"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <Icon
            name="chevron-right"
            size={13}
            className="ml-1"
            aria-hidden="true"
          />
        </Button>
      </div>
    </div>
  );
};
