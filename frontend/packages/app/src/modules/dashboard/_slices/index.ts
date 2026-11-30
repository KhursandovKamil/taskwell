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
} from './dashboardSlice';
export type { DashboardState } from './dashboardSlice';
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
};

export const dashboardSlices = {
  '@dashboard/columns': dashboardReducer,
};
