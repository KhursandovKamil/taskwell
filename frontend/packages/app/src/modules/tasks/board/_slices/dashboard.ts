import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type { DashboardColumn } from '@modules/tasks/board/_consts';
import type { TaskListDTO } from '@modules/tasks/board/_types';
import { TaskStatus } from '@modules/tasks/_types';
import type { TaskDTO } from '@modules/tasks/_types';

export interface ColumnTasksState {
  items: TaskListDTO[];
  total: number;
  page: number;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
}

export interface DragState {
  draggingTaskId: number | null;
  dragSourceStatus: DashboardColumn['status'] | null;
  dragTargetStatus: DashboardColumn['status'] | null;
}

export interface MoveState {
  moving: boolean;
  error: string | null;
  rollbackTask: TaskListDTO | null;
  rollbackIndex: number | null;
  rollbackSourceStatus: DashboardColumn['status'] | null;
  targetStatus: DashboardColumn['status'] | null;
}

export interface CancelState {
  cancelLoading: boolean;
  cancelTaskId: number | null;
  error: string | null;
  rollbackTask: TaskListDTO | null;
  rollbackIndex: number | null;
  rollbackSourceStatus: DashboardColumn['status'] | null;
  targetStatus: DashboardColumn['status'] | null;
}

export interface TaskDetailState {
  taskId: number | null;
  task: TaskDTO | null;
  loading: boolean;
  error: string | null;
}

export interface DashboardState {
  columns: Record<DashboardColumn['status'], ColumnTasksState>;
  drag: DragState;
  move: MoveState;
  cancel: CancelState;
  viewTask: TaskDetailState;
  editTask: TaskDetailState;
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

const initialDragState: DragState = {
  draggingTaskId: null,
  dragSourceStatus: null,
  dragTargetStatus: null,
};

const initialMoveState: MoveState = {
  moving: false,
  error: null,
  rollbackTask: null,
  rollbackIndex: null,
  rollbackSourceStatus: null,
  targetStatus: null,
};

const initialCancelState: CancelState = {
  cancelLoading: false,
  cancelTaskId: null,
  error: null,
  rollbackTask: null,
  rollbackIndex: null,
  rollbackSourceStatus: null,
  targetStatus: null,
};

const initialTaskDetailState: TaskDetailState = {
  taskId: null,
  task: null,
  loading: false,
  error: null,
};

export const initialDashboardState: DashboardState = {
  columns: {
    [TaskStatus.TODO]: { ...initialColumnState },
    [TaskStatus.IN_PROGRESS]: { ...initialColumnState },
    [TaskStatus.DONE]: { ...initialColumnState },
    [TaskStatus.CANCELLED]: { ...initialColumnState },
  },
  drag: { ...initialDragState },
  move: { ...initialMoveState },
  cancel: { ...initialCancelState },
  viewTask: { ...initialTaskDetailState },
  editTask: { ...initialTaskDetailState },
};

export function sortTasksByUpdatedOnDesc(items: TaskListDTO[]): TaskListDTO[] {
  return [...items].sort((a, b) => {
    const aTime = a.updatedOn ? new Date(a.updatedOn).getTime() : NaN;
    const bTime = b.updatedOn ? new Date(b.updatedOn).getTime() : NaN;

    if (Number.isNaN(aTime) && Number.isNaN(bTime)) {
      return 0;
    }

    if (Number.isNaN(aTime)) {
      return 1;
    }

    if (Number.isNaN(bTime)) {
      return -1;
    }

    return bTime - aTime;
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

    dragStart: (
      state,
      action: PayloadAction<{
        taskId: number;
        sourceStatus: DashboardColumn['status'];
      }>,
    ) => {
      const { taskId, sourceStatus } = action.payload;
      state.drag.draggingTaskId = taskId;
      state.drag.dragSourceStatus = sourceStatus;
      state.drag.dragTargetStatus = null;
      state.move.error = null;
    },

    dragEnd: (state) => {
      state.drag.draggingTaskId = null;
      state.drag.dragSourceStatus = null;
      state.drag.dragTargetStatus = null;
    },

    setDragTargetStatus: (
      state,
      action: PayloadAction<DashboardColumn['status'] | null>,
    ) => {
      state.drag.dragTargetStatus = action.payload;
    },

    moveTask: (
      state,
      action: PayloadAction<{
        taskId: number;
        sourceStatus: DashboardColumn['status'];
        targetStatus: DashboardColumn['status'];
      }>,
    ) => {
      const { taskId, sourceStatus, targetStatus } = action.payload;

      if (sourceStatus === targetStatus) {
        return;
      }

      const sourceColumn = state.columns[sourceStatus];
      const taskIndex = sourceColumn.items.findIndex((t) => t.id === taskId);
      if (taskIndex === -1) {
        return;
      }

      const task = sourceColumn.items[taskIndex];

      state.move.moving = true;
      state.move.error = null;
      state.move.targetStatus = targetStatus;
      state.move.rollbackTask = { ...task };
      state.move.rollbackIndex = taskIndex;
      state.move.rollbackSourceStatus = sourceStatus;

      sourceColumn.items.splice(taskIndex, 1);
      state.columns[targetStatus].items.unshift({
        ...task,
        status: targetStatus,
      });
    },

    moveTaskSuccess: (state) => {
      state.move.moving = false;
      state.move.error = null;
      state.move.targetStatus = null;
      state.move.rollbackTask = null;
      state.move.rollbackIndex = null;
      state.move.rollbackSourceStatus = null;
    },

    moveTaskFailure: (
      state,
      action: PayloadAction<{
        error: string;
      }>,
    ) => {
      const { error } = action.payload;
      state.move.moving = false;
      state.move.error = error;

      const {
        rollbackTask,
        rollbackIndex,
        rollbackSourceStatus,
        targetStatus,
      } = state.move;

      if (targetStatus != null && rollbackTask) {
        state.columns[targetStatus].items = state.columns[
          targetStatus
        ].items.filter((t) => t.id !== rollbackTask?.id);
      }

      if (
        rollbackSourceStatus != null &&
        rollbackTask &&
        rollbackIndex != null
      ) {
        const sourceColumn = state.columns[rollbackSourceStatus];
        const alreadyPresent = sourceColumn.items.some(
          (t) => t.id === rollbackTask?.id,
        );
        if (!alreadyPresent) {
          sourceColumn.items.splice(rollbackIndex, 0, {
            ...rollbackTask,
            status: rollbackSourceStatus,
          });
        }
      }

      state.move.rollbackTask = null;
      state.move.rollbackIndex = null;
      state.move.rollbackSourceStatus = null;
      state.move.targetStatus = null;
    },

    cancelTask: (
      state,
      action: PayloadAction<{
        taskId: number;
        status: DashboardColumn['status'];
        task: TaskListDTO;
      }>,
    ) => {
      const { taskId, status, task } = action.payload;
      const column = state.columns[status];
      const taskIndex = column.items.findIndex((t) => t.id === taskId);
      if (taskIndex === -1) {
        return;
      }

      state.cancel.cancelLoading = true;
      state.cancel.cancelTaskId = taskId;
      state.cancel.error = null;
      state.cancel.targetStatus = status;
      state.cancel.rollbackTask = { ...task };
      state.cancel.rollbackIndex = taskIndex;
      state.cancel.rollbackSourceStatus = status;

      column.items.splice(taskIndex, 1);
    },

    cancelTaskSuccess: (state) => {
      state.cancel.cancelLoading = false;
      state.cancel.cancelTaskId = null;
      state.cancel.error = null;
      state.cancel.rollbackTask = null;
      state.cancel.rollbackIndex = null;
      state.cancel.rollbackSourceStatus = null;
      state.cancel.targetStatus = null;
    },

    cancelTaskFailure: (
      state,
      action: PayloadAction<{
        error: string;
      }>,
    ) => {
      const { error } = action.payload;
      state.cancel.cancelLoading = false;
      state.cancel.cancelTaskId = null;
      state.cancel.error = error;

      const { rollbackTask, rollbackIndex, rollbackSourceStatus } =
        state.cancel;

      if (
        rollbackSourceStatus != null &&
        rollbackTask &&
        rollbackIndex != null
      ) {
        const sourceColumn = state.columns[rollbackSourceStatus];
        const alreadyPresent = sourceColumn.items.some(
          (t) => t.id === rollbackTask.id,
        );
        if (!alreadyPresent) {
          sourceColumn.items.splice(rollbackIndex, 0, {
            ...rollbackTask,
            status: rollbackSourceStatus,
          });
        }
      }

      state.cancel.rollbackTask = null;
      state.cancel.rollbackIndex = null;
      state.cancel.rollbackSourceStatus = null;
    },

    openTaskView: (state, action: PayloadAction<number>) => {
      state.viewTask = {
        taskId: action.payload,
        task: null,
        loading: true,
        error: null,
      };
    },

    openTaskEdit: (state, action: PayloadAction<number>) => {
      state.editTask = {
        taskId: action.payload,
        task: null,
        loading: true,
        error: null,
      };
    },

    setViewTask: (state, action: PayloadAction<TaskDTO>) => {
      state.viewTask.task = action.payload;
      state.viewTask.loading = false;
      state.viewTask.error = null;
    },

    setEditTask: (state, action: PayloadAction<TaskDTO>) => {
      state.editTask.task = action.payload;
      state.editTask.loading = false;
      state.editTask.error = null;
    },

    closeTaskView: (state) => {
      state.viewTask = { ...initialTaskDetailState };
    },

    closeTaskEdit: (state) => {
      state.editTask = { ...initialTaskDetailState };
    },

    setViewTaskFailure: (
      state,
      action: PayloadAction<{ taskId: number; error: string }>,
    ) => {
      if (state.viewTask.taskId === action.payload.taskId) {
        state.viewTask.loading = false;
        state.viewTask.error = action.payload.error;
      }
    },

    setEditTaskFailure: (
      state,
      action: PayloadAction<{ taskId: number; error: string }>,
    ) => {
      if (state.editTask.taskId === action.payload.taskId) {
        state.editTask.loading = false;
        state.editTask.error = action.payload.error;
      }
    },
  },

  selectors: {
    columns: (state) => state.columns,
    drag: (state) => state.drag,
    move: (state) => state.move,
    cancel: (state) => state.cancel,
    viewTask: (state) => state.viewTask,
    editTask: (state) => state.editTask,
    draggingTaskId: (state) => state.drag.draggingTaskId,
    cancelLoading: (state) => state.cancel.cancelLoading,
    cancelTaskId: (state) => state.cancel.cancelTaskId,
  },
});
