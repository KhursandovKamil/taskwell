import type { TaskStatus, ALL_STATUS_FILTER } from '@modules/tasks/_types';

export interface TableFilters {
  name: string;
  status: TaskStatus | typeof ALL_STATUS_FILTER;
  insertedOn: string;
}
