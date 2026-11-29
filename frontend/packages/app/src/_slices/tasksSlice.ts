import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type { TaskDTO } from '../_types';

/**
 * Query parameters for the paginated tasks endpoint.
 *
 * `page` is 1-based for the application/UI layer and is converted to the
 * backend's 0-based `Pageable` by the tasks saga.
 */
export interface TasksQueryParams {
  page: number;
  size: number;
  /** `field,dir` (e.g. `name,asc`) or `null` when the default sort applies. */
  sort: string | null;
  name: string | null;
  status: string | null;
  createdOn: string | null;
}

/**
 * Tasks state owned by the application layer.
 *
 * Ticket 07 integration: when a task is created through the create-task
 * popup, `taskAdded` is dispatched so the new task can be rendered by the
 * tasks table. Ticket 06 adds `fetchTasks`/`fetchTasksSuccess`/
 * `fetchTasksFailure` so the table can load paginated tasks through the
 * tasks saga.
 */
export interface TasksState {
  items: TaskDTO[];
  total: number;
  loading: boolean;
  error: string | null;
}

export const initialTasksState: TasksState = {
  items: [],
  total: 0,
  loading: false,
  error: null,
};

export const tasksSlice = createSlice({
  name: 'tasks',
  initialState: initialTasksState,
  reducers: {
    taskAdded: (state, action: PayloadAction<TaskDTO>) => {
      state.items.unshift(action.payload);
      state.total += 1;
    },
    fetchTasks: (state, action: PayloadAction<TasksQueryParams>) => {
      state.loading = true;
      state.error = null;
    },
    fetchTasksSuccess: (
      state,
      action: PayloadAction<{ items: TaskDTO[]; total: number }>,
    ) => {
      state.loading = false;
      state.items = action.payload.items;
      state.total = action.payload.total;
    },
    fetchTasksFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },
  },
});

export const {
  taskAdded,
  fetchTasks,
  fetchTasksSuccess,
  fetchTasksFailure,
} = tasksSlice.actions;

export default tasksSlice.reducer;
