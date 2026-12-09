import { DEFAULT_PAGE_SIZE } from '@consts/pagination';
import type { SortDir, SortField } from '@modules/tasks/table/_types';

export function syncUrl(
  page: number,
  size: number,
  sortField: SortField | null,
  sortDir: SortDir,
) {
  const searchParams = new URLSearchParams();

  if (page !== 1) searchParams.set('page', String(page));
  if (size !== DEFAULT_PAGE_SIZE) searchParams.set('size', String(size));
  if (sortField) searchParams.set('sort', `${sortField},${sortDir}`);

  const query = searchParams.toString();

  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${query ? `?${query}` : ''}`,
  );
}
