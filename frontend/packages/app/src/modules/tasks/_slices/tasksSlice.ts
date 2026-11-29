import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type { ChecklistItemDTO, TaskDTO, TaskListDTO } from '@modules/tasks/_types';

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

export const initialTasksState: TasksState = {
  items: [],
  total: 0,
  loading: false,
  error: null,
  selectedTask: null,
  taskLoading: false,
  taskError: null,
};

export const tasksSlice = createSlice({
  name: '@tasks/tasks',
  initialState: initialTasksState,
  reducers: {
    taskAdded: (state, action: PayloadAction<TaskListDTO>) => {
      state.items.unshift(action.payload);
      state.total += 1;
    },
    fetchTasks: (state, action: PayloadAction<TasksQueryParams>) => {
      state.loading = true;
      state.error = null;
    },
    fetchTasksSuccess: (
      state,
      action: PayloadAction<{ items: TaskListDTO[]; total: number }>,
    ) => {
      state.loading = false;
      state.items = action.payload.items;
      state.total = action.payload.total;
    },
    fetchTasksFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },
    fetchTaskById: (state, action: PayloadAction<{ id: number }>) => {
      state.taskLoading = true;
      state.taskError = null;
      state.selectedTask = null;
    },
    fetchTaskByIdSuccess: (state, action: PayloadAction<TaskDTO>) => {
      state.taskLoading = false;
      state.selectedTask = action.payload;
    },
    fetchTaskByIdFailure: (state, action: PayloadAction<string>) => {
      state.taskLoading = false;
      state.taskError = action.payload;
    },
  },
});

export const {
  taskAdded,
  fetchTasks,
  fetchTasksSuccess,
  fetchTasksFailure,
  fetchTaskById,
  fetchTaskByIdSuccess,
  fetchTaskByIdFailure,
} = tasksSlice.actions;

export default tasksSlice.reducer;
