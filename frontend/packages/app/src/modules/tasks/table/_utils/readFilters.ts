import { ALL_STATUS_FILTER } from '@modules/tasks/_types';
import {
  STORAGE_KEY,
  VALID_STATUSES,
  initialFilters,
} from '@modules/tasks/table/_consts';
import type { TableFilters } from '@modules/tasks/table/_types';

export function readFilters(): TableFilters {
  const raw = localStorage.getItem(STORAGE_KEY);

  if (!raw) {
    return initialFilters;
  }

  const parsed = JSON.parse(raw);

  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    return {
      name: typeof parsed.name === 'string' ? parsed.name : '',
      status: VALID_STATUSES.includes(parsed.status as TableFilters['status'])
        ? (parsed.status as TableFilters['status'])
        : ALL_STATUS_FILTER,
      insertedOn:
        typeof parsed.insertedOn === 'string' ? parsed.insertedOn : '',
    };
  }

  return initialFilters;
}
