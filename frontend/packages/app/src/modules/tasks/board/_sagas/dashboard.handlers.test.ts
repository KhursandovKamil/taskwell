import {
  handleLoadColumnTasks,
  handleLoadColumnTasksNext,
  handleMoveTask,
  handleOpenTaskView,
  handleOpenTaskEdit,
} from './dashboard';
import { tasksDashboardSlice } from '@modules/tasks/board/_slices';
import type { TaskListDTO } from '@modules/tasks/board/_types';
import { TaskStatus } from '@modules/tasks/_types';
import type { RootState } from '@store/store';
import { apiClient } from '@api/client';
import { DEFAULT_PAGE_SIZE } from '@consts/pagination';

jest.mock('@api/client', () => ({
  apiClient: { get: jest.fn(), put: jest.fn() },
}));

const getMock = apiClient.get as jest.Mock;
const putMock = apiClient.put as jest.Mock;

const task: TaskListDTO = {
  id: 7,
  name: 'Write spec',
  description: 'Draft the spec',
  status: 'TODO',
  insertedOn: '2024-01-01T00:00:00Z',
  updatedOn: '2024-01-01T00:00:00Z',
};

function makeMockState(overrides: Record<string, any> = {}): RootState {
  return {
    '@tasks/board': {
      columns: {
        TODO: {
          items: [],
          page: 1,
          loading: false,
          loadingMore: false,
          error: null,
          hasMore: true,
        },
        IN_PROGRESS: {
          items: [],
          page: 1,
          loading: false,
          loadingMore: false,
          error: null,
          hasMore: true,
        },
        DONE: {
          items: [task],
          page: 1,
          loading: false,
          loadingMore: false,
          error: null,
          hasMore: true,
        },
      },
      drag: {
        draggingTaskId: null,
        dragSourceStatus: null,
        dragTargetStatus: null,
      },
      move: {
        moving: false,
        error: null,
        rollbackTask: null,
        rollbackIndex: null,
        rollbackSourceStatus: null,
        targetStatus: null,
      },
      deletion: {
        deleteLoading: false,
        deleteTaskId: null,
        error: null,
        rollbackTask: null,
        rollbackIndex: null,
        rollbackSourceStatus: null,
        targetStatus: null,
      },
      viewTask: { taskId: null, task: null, loading: false, error: null },
      editTask: { taskId: null, task: null, loading: false, error: null },
      ...overrides,
    },
  } as unknown as RootState;
}

beforeEach(() => {
  jest.clearAllMocks();
  getMock.mockReset();
  putMock.mockReset();
  getMock.mockResolvedValue({ data: { content: [], totalElements: 0 } });
  putMock.mockResolvedValue({});
});

function takeCallEffect(gen: Generator) {
  const result = gen.next();
  expect(result.done).toBe(false);
  expect(result.value.type).toBe('CALL');
  return result.value;
}

function takeSelectEffect(gen: Generator, mockState: RootState) {
  const selectResult = gen.next();
  expect(selectResult.done).toBe(false);
  expect(selectResult.value.type).toBe('SELECT');
  const { selector, args } = selectResult.value.payload;
  const selectedValue = selector(mockState, ...args);
  return gen.next(selectedValue);
}

describe('handleLoadColumnTasks', () => {
  it('dispatches loadColumnTasksSuccess on successful API response', () => {
    const action = tasksDashboardSlice.actions.loadColumnTasks({
      status: TaskStatus.TODO,
      page: 1,
      size: 20,
    });
    const resolvedResponse = { data: { content: [task], totalElements: 1 } };
    getMock.mockResolvedValueOnce(resolvedResponse);

    const gen = handleLoadColumnTasks(action as any);
    const callEffect = takeCallEffect(gen);
    callEffect.payload.fn();
    const successPut = gen.next(resolvedResponse).value;

    expect(successPut.type).toBe('PUT');
    expect(successPut.payload.action).toEqual(
      tasksDashboardSlice.actions.loadColumnTasksSuccess({
        status: TaskStatus.TODO,
        items: [task],
        total: 1,
        page: 1,
      }),
    );
    expect(gen.next().done).toBe(true);
  });

  it('dispatches loadColumnTasksFailure on API error', () => {
    const action = tasksDashboardSlice.actions.loadColumnTasks({
      status: TaskStatus.TODO,
      page: 1,
      size: 20,
    });
    getMock.mockRejectedValueOnce(new Error('Network error'));

    const gen = handleLoadColumnTasks(action as any);
    const callEffect = takeCallEffect(gen);
    void callEffect.payload.fn().catch(() => {});

    const failurePut = gen.throw(new Error('Network error')).value;
    expect(failurePut.type).toBe('PUT');
    expect(failurePut.payload.action).toEqual(
      tasksDashboardSlice.actions.loadColumnTasksFailure({
        status: TaskStatus.TODO,
        error: 'Network error',
      }),
    );
    expect(gen.next().done).toBe(true);
  });
});

describe('handleLoadColumnTasksNext', () => {
  it('dispatches loadColumnTasksNextSuccess on successful API response', () => {
    const action = tasksDashboardSlice.actions.loadColumnTasksNext({
      status: TaskStatus.TODO,
      page: 2,
      size: 20,
    });
    const resolvedResponse = { data: { content: [task], totalElements: 3 } };
    getMock.mockResolvedValueOnce(resolvedResponse);

    const gen = handleLoadColumnTasksNext(action as any);
    const callEffect = takeCallEffect(gen);
    callEffect.payload.fn();
    const successPut = gen.next(resolvedResponse).value;

    expect(successPut.type).toBe('PUT');
    expect(successPut.payload.action).toEqual(
      tasksDashboardSlice.actions.loadColumnTasksNextSuccess({
        status: TaskStatus.TODO,
        items: [task],
        total: 3,
        page: 2,
      }),
    );
    expect(gen.next().done).toBe(true);
  });

  it('dispatches loadColumnTasksNextFailure on API error', () => {
    const action = tasksDashboardSlice.actions.loadColumnTasksNext({
      status: TaskStatus.TODO,
      page: 2,
      size: 20,
    });
    getMock.mockRejectedValueOnce(new Error('Network error'));

    const gen = handleLoadColumnTasksNext(action as any);
    const callEffect = takeCallEffect(gen);
    void callEffect.payload.fn().catch(() => {});

    const failurePut = gen.throw(new Error('Network error')).value;
    expect(failurePut.type).toBe('PUT');
    expect(failurePut.payload.action).toEqual(
      tasksDashboardSlice.actions.loadColumnTasksNextFailure({
        status: TaskStatus.TODO,
        error: 'Network error',
      }),
    );
    expect(gen.next().done).toBe(true);
  });
});

describe('handleMoveTask', () => {
  const moveAction = tasksDashboardSlice.actions.moveTask({
    taskId: 7,
    sourceStatus: TaskStatus.TODO,
    targetStatus: TaskStatus.DONE,
  });

  it('calls updateTaskStatus, then confirms move and refetches target column', () => {
    const mockState = makeMockState();
    const gen = handleMoveTask(moveAction as any);

    const afterSelect = takeSelectEffect(gen, mockState);
    expect(afterSelect.done).toBe(false);
    expect(afterSelect.value.type).toBe('CALL');

    const callEffect = afterSelect.value;
    putMock.mockResolvedValueOnce({});
    callEffect.payload.fn();
    expect(putMock).toHaveBeenCalledWith('/api/tasks/7', {
      name: 'Write spec',
      description: 'Draft the spec',
      status: 'DONE',
      checklistItems: null,
    });

    const successPut = gen.next().value;
    expect(successPut.type).toBe('PUT');
    expect(successPut.payload.action).toEqual(
      tasksDashboardSlice.actions.moveTaskSuccess(),
    );

    const refetchPut = gen.next().value;
    expect(refetchPut.type).toBe('PUT');
    expect(refetchPut.payload.action).toEqual(
      tasksDashboardSlice.actions.loadColumnTasks({
        status: TaskStatus.DONE,
        page: 1,
        size: DEFAULT_PAGE_SIZE,
      }),
    );

    expect(gen.next().done).toBe(true);
  });

  it('dispatches moveTaskFailure when task is not found in target column', () => {
    const mockState = makeMockState({
      columns: {
        TODO: {
          items: [],
          page: 1,
          loading: false,
          loadingMore: false,
          error: null,
          hasMore: true,
        },
        IN_PROGRESS: {
          items: [],
          page: 1,
          loading: false,
          loadingMore: false,
          error: null,
          hasMore: true,
        },
        DONE: {
          items: [],
          page: 1,
          loading: false,
          loadingMore: false,
          error: null,
          hasMore: true,
        },
      },
    });
    const gen = handleMoveTask(moveAction as any);

    const afterSelect = takeSelectEffect(gen, mockState);
    expect(afterSelect.done).toBe(false);
    expect(afterSelect.value.type).toBe('PUT');
    expect(afterSelect.value.payload.action).toEqual(
      tasksDashboardSlice.actions.moveTaskFailure({
        error: 'Task not found in target column.',
      }),
    );
    expect(gen.next().done).toBe(true);
  });

  it('dispatches moveTaskFailure when updateTaskStatus API call fails', () => {
    const mockState = makeMockState();
    const gen = handleMoveTask(moveAction as any);

    const afterSelect = takeSelectEffect(gen, mockState);
    expect(afterSelect.done).toBe(false);
    expect(afterSelect.value.type).toBe('CALL');

    putMock.mockRejectedValueOnce(new Error('Server error'));
    const callEffect = afterSelect.value;
    void callEffect.payload.fn().catch(() => {});

    const failurePut = gen.throw(new Error('Server error')).value;
    expect(failurePut.type).toBe('PUT');
    expect(failurePut.payload.action).toEqual(
      tasksDashboardSlice.actions.moveTaskFailure({ error: 'Server error' }),
    );
    expect(gen.next().done).toBe(true);
  });
});

describe('handleOpenTaskView', () => {
  it('dispatches setViewTask on successful API response', () => {
    const action = tasksDashboardSlice.actions.openTaskView(7);
    const taskDto = { ...task, checklistItems: [] };
    const resolvedResponse = { data: taskDto };
    getMock.mockResolvedValueOnce(resolvedResponse);

    const gen = handleOpenTaskView(action as any);
    const callEffect = takeCallEffect(gen);
    callEffect.payload.fn();
    const successPut = gen.next(resolvedResponse).value;

    expect(successPut.type).toBe('PUT');
    expect(successPut.payload.action).toEqual(
      tasksDashboardSlice.actions.setViewTask(taskDto),
    );
    expect(gen.next().done).toBe(true);
  });

  it('dispatches setViewTaskFailure on API error', () => {
    const action = tasksDashboardSlice.actions.openTaskView(999);
    getMock.mockRejectedValueOnce(new Error('Not found'));

    const gen = handleOpenTaskView(action as any);
    const callEffect = takeCallEffect(gen);
    void callEffect.payload.fn().catch(() => {});

    const failurePut = gen.throw(new Error('Not found')).value;
    expect(failurePut.type).toBe('PUT');
    expect(failurePut.payload.action).toEqual(
      tasksDashboardSlice.actions.setViewTaskFailure({
        taskId: 999,
        error: 'Not found',
      }),
    );
    expect(gen.next().done).toBe(true);
  });
});

describe('handleOpenTaskEdit', () => {
  it('dispatches setEditTask on successful API response', () => {
    const action = tasksDashboardSlice.actions.openTaskEdit(7);
    const taskDto = { ...task, checklistItems: [] };
    const resolvedResponse = { data: taskDto };
    getMock.mockResolvedValueOnce(resolvedResponse);

    const gen = handleOpenTaskEdit(action as any);
    const callEffect = takeCallEffect(gen);
    callEffect.payload.fn();
    const successPut = gen.next(resolvedResponse).value;

    expect(successPut.type).toBe('PUT');
    expect(successPut.payload.action).toEqual(
      tasksDashboardSlice.actions.setEditTask(taskDto),
    );
    expect(gen.next().done).toBe(true);
  });

  it('dispatches setEditTaskFailure on API error', () => {
    const action = tasksDashboardSlice.actions.openTaskEdit(999);
    getMock.mockRejectedValueOnce(new Error('Not found'));

    const gen = handleOpenTaskEdit(action as any);
    const callEffect = takeCallEffect(gen);
    void callEffect.payload.fn().catch(() => {});

    const failurePut = gen.throw(new Error('Not found')).value;
    expect(failurePut.type).toBe('PUT');
    expect(failurePut.payload.action).toEqual(
      tasksDashboardSlice.actions.setEditTaskFailure({
        taskId: 999,
        error: 'Not found',
      }),
    );
    expect(gen.next().done).toBe(true);
  });
});
