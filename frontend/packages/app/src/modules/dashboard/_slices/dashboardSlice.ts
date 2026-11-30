import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type { DashboardColumn } from '@modules/dashboard/_consts';
import type { TaskListDTO } from '@modules/dashboard/_types';

export interface ColumnTasksState {
  items: TaskListDTO[];
  total: number;
  page: number; // last loaded page (1-based); 0 means not loaded yet
  loading: boolean; // initial page load
  loadingMore: boolean; // next-page load
  error: string | null;
  hasMore: boolean;
}

export interface DashboardState {
  columns: Record<DashboardColumn['status'], ColumnTasksState>;
}

const initialColumnState: ColumnTasksState = {
  items: [],
  total: 0,
  page: 0,
  loading: false,
  loadingMore: false,
  error: null,
  hasMore: true,
};

export const initialDashboardState: DashboardState = {
  columns: {
    TODO: { ...initialColumnState },
    IN_PROGRESS: { ...initialColumnState },
    DONE: { ...initialColumnState },
  },
};

/**
 * Sorts tasks by `updatedOn` descending (most recent first).
 *
 * Tasks with a missing, `null`, or invalid `updatedOn` are treated as the
 * oldest and sink to the bottom. The sort is stable: tasks with equal
 * timestamps keep their relative order. Returns a new array; the input is
 * never mutated.
 */
export function sortTasksByUpdatedOnDesc(items: TaskListDTO[]): TaskListDTO[] {
  return [...items].sort((a, b) => {
    const aTime = a.updatedOn ? new Date(a.updatedOn).getTime() : NaN;
    const bTime = b.updatedOn ? new Date(b.updatedOn).getTime() : NaN;

    if (Number.isNaN(aTime) && Number.isNaN(bTime)) {
      return 0;
    }
    if (Number.isNaN(aTime)) {
      return 1; // a has no usable timestamp -> treat as oldest
    }
    if (Number.isNaN(bTime)) {
      return -1; // b has no usable timestamp -> treat as oldest
    }
    return bTime - aTime; // descending: most recent first
  });
}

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
        page: number;
      }>,
    ) => {
      const { status, items, total, page } = action.payload;
      const column = state.columns[status];
      column.loading = false;
      column.loadingMore = false;
      column.items = sortTasksByUpdatedOnDesc(items);
      column.total = total;
      column.page = page;
      column.hasMore = column.items.length < column.total;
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
    loadColumnTasksNext: (
      state,
      action: PayloadAction<{
        status: DashboardColumn['status'];
        page: number;
        size: number;
      }>,
    ) => {
      const { status } = action.payload;
      state.columns[status].loadingMore = true;
      state.columns[status].error = null;
    },
    loadColumnTasksNextSuccess: (
      state,
      action: PayloadAction<{
        status: DashboardColumn['status'];
        items: TaskListDTO[];
        total: number;
        page: number;
      }>,
    ) => {
      const { status, items, total, page } = action.payload;
      const column = state.columns[status];
      column.loadingMore = false;
      column.loading = false;
      column.items = sortTasksByUpdatedOnDesc([...column.items, ...items]);
      column.total = total;
      column.page = page;
      column.hasMore = column.items.length < column.total;
    },
    loadColumnTasksNextFailure: (
      state,
      action: PayloadAction<{
        status: DashboardColumn['status'];
        error: string;
      }>,
    ) => {
      const { status, error } = action.payload;
      state.columns[status].loadingMore = false;
      state.columns[status].error = error;
    },
  },
});

export const {
  loadColumnTasks,
  loadColumnTasksFailure,
  loadColumnTasksSuccess,
  loadColumnTasksNext,
  loadColumnTasksNextFailure,
  loadColumnTasksNextSuccess,
} = dashboardSlice.actions;

export default dashboardSlice.reducer;
