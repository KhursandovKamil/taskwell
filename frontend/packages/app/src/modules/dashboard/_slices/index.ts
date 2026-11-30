import dashboardReducer, {
  loadColumnTasks,
  loadColumnTasksFailure,
  loadColumnTasksSuccess,
  loadColumnTasksNext,
  loadColumnTasksNextFailure,
  loadColumnTasksNextSuccess,
} from './dashboardSlice';
export type { DashboardState } from './dashboardSlice';
export {
  loadColumnTasks,
  loadColumnTasksFailure,
  loadColumnTasksSuccess,
  loadColumnTasksNext,
  loadColumnTasksNextFailure,
  loadColumnTasksNextSuccess,
};

export const dashboardSlices = {
  '@dashboard/columns': dashboardReducer,
};
