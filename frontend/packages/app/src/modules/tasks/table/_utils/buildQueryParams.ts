import { ALL_STATUS_FILTER } from '@modules/tasks/_types';
import type { TasksQueryParams } from '@modules/tasks/_types';
import type {
  SortDir,
  SortField,
  TableFilters,
} from '@modules/tasks/table/_types';

export function buildQueryParams(
  page: number,
  size: number,
  sortField: SortField | null,
  sortDir: SortDir,
  filters: TableFilters,
): TasksQueryParams {
  return {
    page,
    size,
    sort: sortField ? `${sortField},${sortDir}` : null,
    name: filters.name || null,
    status: filters.status === ALL_STATUS_FILTER ? null : filters.status,
    insertedOn: filters.insertedOn || null,
  };
}
