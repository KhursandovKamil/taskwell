export interface DashboardColumn {
  readonly status: 'TODO' | 'IN_PROGRESS' | 'DONE';
  readonly label: string;
}

export const DASHBOARD_COLUMNS: readonly DashboardColumn[] = [
  { status: 'TODO', label: 'To do' },
  { status: 'IN_PROGRESS', label: 'In progress' },
  { status: 'DONE', label: 'Done' },
];
