import dashboardReducer, {
  loadColumnTasks,
  loadColumnTasksFailure,
  loadColumnTasksSuccess,
} from './dashboardSlice';
export type { DashboardState } from './dashboardSlice';
export {
  loadColumnTasks,
  loadColumnTasksFailure,
  loadColumnTasksSuccess,
};

export const dashboardSlices = {
  '@dashboard/columns': dashboardReducer,
};
