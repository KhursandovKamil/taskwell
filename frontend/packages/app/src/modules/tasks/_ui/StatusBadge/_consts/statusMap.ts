import { TaskStatus } from '@modules/tasks/_types';

export interface StatusEntry {
  readonly label: string;
  readonly variant: 'primary' | 'success' | 'secondary';
  readonly icon: string;
}

/**
 * Single source of truth for per-status badge configuration.
 * Keyed by status; includes an `ALL` entry for the "all statuses" filter option.
 */
export const statusMap: Record<TaskStatus | 'ALL', StatusEntry> = {
  [TaskStatus.TODO]: { label: 'To do', variant: 'primary', icon: 'circle' },
  [TaskStatus.IN_PROGRESS]: {
    label: 'In progress',
    variant: 'secondary',
    icon: 'hourglass-split',
  },
  [TaskStatus.DONE]: { label: 'Done', variant: 'success', icon: 'check-circle' },
  [TaskStatus.CANCELLED]: {
    label: 'Cancelled',
    variant: 'secondary',
    icon: 'x-circle',
  },
  ALL: { label: 'All statuses', variant: 'secondary', icon: 'circle' },
};
