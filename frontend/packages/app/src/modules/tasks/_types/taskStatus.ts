export enum TaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE = 'DONE',
  CANCELLED = 'CANCELLED',
}

/** Filter option meaning "all statuses". Not a task status itself — kept separate from the enum. */
export const ALL_STATUS_FILTER = 'ALL' as const;
