import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type {
  TaskDTO,
  TaskListDTO,
  TasksQueryParams,
  TasksState,
} from '@modules/tasks/_types';

const initialTasksState: TasksState = {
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

  selectors: {
    items: (state) => state.items,
    total: (state) => state.total,
    loading: (state) => state.loading,
    error: (state) => state.error,
    selectedTask: (state) => state.selectedTask,
    taskLoading: (state) => state.taskLoading,
    taskError: (state) => state.taskError,
  },
});
