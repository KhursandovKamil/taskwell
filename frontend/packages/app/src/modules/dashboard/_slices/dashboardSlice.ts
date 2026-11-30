import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type { DashboardColumn } from '@modules/dashboard/_consts';
import type { TaskListDTO } from '@modules/dashboard/_types';

export interface ColumnTasksState {
  items: TaskListDTO[];
  total: number;
  loading: boolean;
  error: string | null;
}

export interface DashboardState {
  columns: Record<DashboardColumn['status'], ColumnTasksState>;
}

const initialColumnState: ColumnTasksState = {
  items: [],
  total: 0,
  loading: false,
  error: null,
};

export const initialDashboardState: DashboardState = {
  columns: {
    TODO: { ...initialColumnState },
    IN_PROGRESS: { ...initialColumnState },
    DONE: { ...initialColumnState },
  },
};

export const dashboardSlice = createSlice({
  name: '@dashboard/columns',
  initialState: initialDashboardState,
  reducers: {
    loadColumnTasks: (
      state,
      action: PayloadAction<{
        status: DashboardColumn['status'];
        page: number;
        size: number;
      }>,
    ) => {
      const { status } = action.payload;
      state.columns[status].loading = true;
      state.columns[status].error = null;
    },
    loadColumnTasksSuccess: (
      state,
      action: PayloadAction<{
        status: DashboardColumn['status'];
        items: TaskListDTO[];
        total: number;
      }>,
    ) => {
      const { status, items, total } = action.payload;
      state.columns[status].loading = false;
      state.columns[status].items = items;
      state.columns[status].total = total;
    },
    loadColumnTasksFailure: (
      state,
      action: PayloadAction<{
        status: DashboardColumn['status'];
        error: string;
      }>,
    ) => {
      const { status, error } = action.payload;
      state.columns[status].loading = false;
      state.columns[status].error = error;
    },
  },
});

export const {
  loadColumnTasks,
  loadColumnTasksSuccess,
  loadColumnTasksFailure,
} = dashboardSlice.actions;

export default dashboardSlice.reducer;
