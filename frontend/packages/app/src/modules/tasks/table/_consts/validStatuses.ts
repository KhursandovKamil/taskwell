import { TaskStatus, ALL_STATUS_FILTER } from '@modules/tasks/_types';
import type { TableFilters } from '@modules/tasks/table/_types';

export const VALID_STATUSES: readonly TableFilters['status'][] = [
  ALL_STATUS_FILTER,
  TaskStatus.TODO,
  TaskStatus.IN_PROGRESS,
  TaskStatus.DONE,
];
