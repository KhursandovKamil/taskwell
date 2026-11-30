import dashboardReducer, {
  loadColumnTasks,
  loadColumnTasksFailure,
  loadColumnTasksSuccess,
  loadColumnTasksNext,
  loadColumnTasksNextFailure,
  loadColumnTasksNextSuccess,
  dragStart,
  dragEnd,
  setDragTargetStatus,
  moveTask,
  moveTaskSuccess,
  moveTaskFailure,
  cancelTask,
  cancelTaskSuccess,
  cancelTaskFailure,
} from './dashboardSlice';
export type { DashboardState, CancelState } from './dashboardSlice';
export {
  loadColumnTasks,
  loadColumnTasksFailure,
  loadColumnTasksSuccess,
  loadColumnTasksNext,
  loadColumnTasksNextFailure,
  loadColumnTasksNextSuccess,
  dragStart,
  dragEnd,
  setDragTargetStatus,
  moveTask,
  moveTaskSuccess,
  moveTaskFailure,
  cancelTask,
  cancelTaskSuccess,
  cancelTaskFailure,
};

export const dashboardSlices = {
  '@dashboard/columns': dashboardReducer,
};
