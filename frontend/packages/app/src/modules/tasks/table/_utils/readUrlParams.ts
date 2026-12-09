import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from '@consts/pagination';
import { VALID_SORT_FIELDS } from '@modules/tasks/table/_consts';
import type { SortDir, SortField } from '@modules/tasks/table/_types';

export function readUrlParams(): {
  page: number;
  size: number;
  sortField: SortField | null;
  sortDir: SortDir;
} {
  const params = new URLSearchParams(window.location.search);

  let page = Number(params.get('page') ?? '1');

  if (!Number.isFinite(page) || page < 1) {
    page = 1;
  }

  let size = Number(params.get('size') ?? String(DEFAULT_PAGE_SIZE));

  if (!PAGE_SIZE_OPTIONS.includes(size)) {
    size = DEFAULT_PAGE_SIZE;
  }

  let sortField: SortField | null = null;
  let sortDir: SortDir = 'asc';

  const rawSort = params.get('sort');

  if (rawSort) {
    const [field, dir] = rawSort.split(',');

    if (
      field != null &&
      VALID_SORT_FIELDS.includes(field as SortField) &&
      (dir === 'asc' || dir === 'desc')
    ) {
      sortField = field as SortField;
      sortDir = dir;
    }
  }

  return { page, size, sortField, sortDir };
}
