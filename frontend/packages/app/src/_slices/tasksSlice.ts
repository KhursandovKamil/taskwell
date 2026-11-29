import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type { TaskDTO } from '../_types';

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
