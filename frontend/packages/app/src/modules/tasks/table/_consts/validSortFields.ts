import type { SortField } from '@modules/tasks/table/_types';

export const VALID_SORT_FIELDS: readonly SortField[] = [
  'name',
  'insertedOn',
  'updatedOn',
  'status',
];
