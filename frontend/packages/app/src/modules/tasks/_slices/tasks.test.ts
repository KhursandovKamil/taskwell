import { tasksSlice } from '@modules/tasks/_slices';
import type {
  TaskDTO,
  TaskListDTO,
  TasksQueryParams,
} from '@modules/tasks/_types';

const task: TaskListDTO = {
  id: 1,
  name: 'Task',
  description: '',
  status: 'TODO',
  insertedOn: '2024-01-01T00:00:00Z',
  updatedOn: '2024-01-01T00:00:00Z',
};

const taskDto: TaskDTO = {
  ...task,
  checklistItems: [],
};

describe('tasks slice', () => {
  it('has the expected initial state', () => {
    const state = tasksSlice.reducer(undefined, { type: '@@init' });
    expect(state.items).toEqual([]);
    expect(state.total).toBe(0);
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.selectedTask).toBeNull();
    expect(state.taskLoading).toBe(false);
    expect(state.taskError).toBeNull();
  });

  it('taskAdded prepends the task and increments the total', () => {
    const state = tasksSlice.reducer(
      {
        items: [task],
        total: 1,
        loading: false,
        error: null,
        selectedTask: null,
        taskLoading: false,
        taskError: null,
      } as any,
      tasksSlice.actions.taskAdded(task),
    );
    expect(state.items.map((t) => t.id)).toEqual([1, 1]);
    expect(state.total).toBe(2);
  });

  it('fetchTasks sets loading and clears the error', () => {
    const state = tasksSlice.reducer(
      {
        items: [],
        total: 0,
        loading: false,
        error: 'boom',
        selectedTask: null,
        taskLoading: false,
        taskError: null,
      } as any,
      tasksSlice.actions.fetchTasks({
        page: 1,
        size: 20,
        sort: null,
        name: null,
        status: null,
        insertedOn: null,
      } as TasksQueryParams),
    );
    expect(state.loading).toBe(true);
    expect(state.error).toBeNull();
  });

  it('fetchTasksSuccess sets items and total and clears loading', () => {
    const state = tasksSlice.reducer(
      {
        items: [],
        total: 0,
        loading: true,
        error: null,
        selectedTask: null,
        taskLoading: false,
        taskError: null,
      } as any,
      tasksSlice.actions.fetchTasksSuccess({ items: [task], total: 1 }),
    );
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.items).toEqual([task]);
    expect(state.total).toBe(1);
  });

  it('fetchTasksFailure sets loading false and stores the error', () => {
    const state = tasksSlice.reducer(
      {
        items: [],
        total: 0,
        loading: true,
        error: null,
        selectedTask: null,
        taskLoading: false,
        taskError: null,
      } as any,
      tasksSlice.actions.fetchTasksFailure('Network down'),
    );
    expect(state.loading).toBe(false);
    expect(state.error).toBe('Network down');
  });

  it('fetchTaskById starts the per-task load and clears the selection', () => {
    const state = tasksSlice.reducer(
      {
        items: [],
        total: 0,
        loading: false,
        error: null,
        selectedTask: taskDto,
        taskLoading: false,
        taskError: null,
      } as any,
      tasksSlice.actions.fetchTaskById({ id: 2 }),
    );
    expect(state.taskLoading).toBe(true);
    expect(state.taskError).toBeNull();
    expect(state.selectedTask).toBeNull();
  });

  it('fetchTaskByIdSuccess stores the task and clears loading', () => {
    const state = tasksSlice.reducer(
      {
        items: [],
        total: 0,
        loading: false,
        error: null,
        selectedTask: null,
        taskLoading: true,
        taskError: null,
      } as any,
      tasksSlice.actions.fetchTaskByIdSuccess(taskDto),
    );
    expect(state.taskLoading).toBe(false);
    expect(state.selectedTask).toEqual(taskDto);
  });

  it('fetchTaskByIdFailure stores the error and clears loading', () => {
    const state = tasksSlice.reducer(
      {
        items: [],
        total: 0,
        loading: false,
        error: null,
        selectedTask: null,
        taskLoading: true,
        taskError: null,
      } as any,
      tasksSlice.actions.fetchTaskByIdFailure('Not found'),
    );
    expect(state.taskLoading).toBe(false);
    expect(state.taskError).toBe('Not found');
    expect(state.selectedTask).toBeNull();
  });

  it('exposes every state field through slice selectors', () => {
    const state = tasksSlice.reducer(
      undefined,
      tasksSlice.actions.fetchTasksSuccess({ items: [task], total: 1 }),
    );
    const root = { [tasksSlice.name]: state };

    expect(tasksSlice.selectors.items(root)).toEqual([task]);
    expect(tasksSlice.selectors.total(root)).toBe(1);
    expect(tasksSlice.selectors.loading(root)).toBe(false);
    expect(tasksSlice.selectors.error(root)).toBeNull();
    expect(tasksSlice.selectors.selectedTask(root)).toBeNull();
    expect(tasksSlice.selectors.taskLoading(root)).toBe(false);
    expect(tasksSlice.selectors.taskError(root)).toBeNull();
  });
});
