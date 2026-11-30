import type { TaskDTO, TaskListDTO } from './tasks';

export interface TasksQueryParams {
  page: number;
  size: number;
  /** `field,dir` (e.g. `name,asc`) or `null` when the default sort applies. */
  sort: string | null;
  name: string | null;
  status: string | null;
  createdOn: string | null;
}

export interface TasksState {
  items: TaskListDTO[];
  total: number;
  loading: boolean;
  error: string | null;
  selectedTask: TaskDTO | null;
  taskLoading: boolean;
  taskError: string | null;
}
