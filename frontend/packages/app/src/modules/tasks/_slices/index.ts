import tasksReducer, {
  taskAdded,
  fetchTasks,
  fetchTasksSuccess,
  fetchTasksFailure,
  fetchTaskById,
  fetchTaskByIdSuccess,
  fetchTaskByIdFailure,
} from './tasksSlice';
export type { TasksState, TasksQueryParams } from './tasksSlice';
export {
  taskAdded,
  fetchTasks,
  fetchTasksSuccess,
  fetchTasksFailure,
  fetchTaskById,
  fetchTaskByIdSuccess,
  fetchTaskByIdFailure,
};

export const tasksSlices = {
  '@tasks/tasks': tasksReducer,
};
