import tasksReducer, {
  taskAdded,
  fetchTasks,
  fetchTasksSuccess,
  fetchTasksFailure,
  fetchTaskById,
  fetchTaskByIdSuccess,
  fetchTaskByIdFailure,
} from './tasks';
export type { TasksState, TasksQueryParams } from './tasks';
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
