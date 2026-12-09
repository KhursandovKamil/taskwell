import { ALL_STATUS_FILTER } from '@modules/tasks/_types';
import type { TableFilters } from '@modules/tasks/table/_types';

export const initialFilters: TableFilters = {
  name: '',
  status: ALL_STATUS_FILTER,
  insertedOn: '',
};
