import { TaskStatus } from '@modules/tasks/_types';

export interface DashboardColumn {
  readonly status: TaskStatus;
  readonly label: string;
}

export const DASHBOARD_COLUMNS: readonly DashboardColumn[] = [
  { status: TaskStatus.TODO, label: 'To do' },
  { status: TaskStatus.IN_PROGRESS, label: 'In progress' },
  { status: TaskStatus.DONE, label: 'Done' },
];
