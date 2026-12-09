import { tasksDashboardSlice } from '@modules/tasks/board/_slices';
import {
  sortTasksByUpdatedOnDesc,
  initialDashboardState,
} from '@modules/tasks/board/_slices/dashboard';
import type { TaskListDTO } from '@modules/tasks/board/_types';
import { TaskStatus } from '@modules/tasks/_types';
import type { DashboardState } from '@modules/tasks/board/_slices/dashboard';

const { cancelTask, cancelTaskSuccess, cancelTaskFailure } =
  tasksDashboardSlice.actions;

function makeTask(overrides: Partial<TaskListDTO>): TaskListDTO {
  return {
    id: 1,
    name: 'Task',
    description: '',
    status: 'TODO',
    insertedOn: '2024-01-01T00:00:00Z',
    updatedOn: '2024-01-01T00:00:00Z',
    ...overrides,
  } as TaskListDTO;
}

describe('sortTasksByUpdatedOnDesc', () => {
  it('sorts by updatedOn descending (most recent first)', () => {
    const items = [
      makeTask({ id: 1, updatedOn: '2024-01-01T10:00:00Z' }),
      makeTask({ id: 2, updatedOn: '2024-01-01T12:00:00Z' }),
      makeTask({ id: 3, updatedOn: '2024-01-01T11:00:00Z' }),
    ];

    const result = sortTasksByUpdatedOnDesc(items);

    expect(result.map((t) => t.id)).toEqual([2, 3, 1]);
  });

  it('sinks missing, null, and empty-string updatedOn to the bottom', () => {
    const items = [
      makeTask({ id: 1, updatedOn: '2024-01-01T12:00:00Z' }),
      makeTask({ id: 2, updatedOn: '' as unknown as string }),
      makeTask({ id: 3, updatedOn: null as unknown as string }),
      makeTask({ id: 4, updatedOn: undefined as unknown as string }),
    ];

    const result = sortTasksByUpdatedOnDesc(items);

    expect(result[0].id).toBe(1);
    expect(result.slice(1).map((t) => t.id)).toEqual([2, 3, 4]);
  });

  it('treats invalid date strings as oldest (sink to bottom)', () => {
    const items = [
      makeTask({ id: 1, updatedOn: 'not-a-date' }),
      makeTask({ id: 2, updatedOn: '2024-01-01T12:00:00Z' }),
      makeTask({ id: 3, updatedOn: 'also-invalid' }),
    ];

    const result = sortTasksByUpdatedOnDesc(items);

    expect(result[0].id).toBe(2);
    expect(result.map((t) => t.id)).toEqual([2, 1, 3]);
  });

  it('keeps relative order for equal updatedOn (stable)', () => {
    const items = [
      makeTask({ id: 1, updatedOn: '2024-01-01T12:00:00Z' }),
      makeTask({ id: 2, updatedOn: '2024-01-01T12:00:00Z' }),
      makeTask({ id: 3, updatedOn: '2024-01-01T12:00:00Z' }),
    ];

    const result = sortTasksByUpdatedOnDesc(items);

    expect(result.map((t) => t.id)).toEqual([1, 2, 3]);
  });

  it('does not mutate the input array', () => {
    const items = [
      makeTask({ id: 1, updatedOn: '2024-01-01T10:00:00Z' }),
      makeTask({ id: 2, updatedOn: '2024-01-01T12:00:00Z' }),
      makeTask({ id: 3, updatedOn: '2024-01-01T11:00:00Z' }),
    ];
    const before = items.map((t) => ({ ...t }));

    sortTasksByUpdatedOnDesc(items);

    expect(items).toEqual(before);
  });

  it('returns an empty array for empty input', () => {
    expect(sortTasksByUpdatedOnDesc([])).toEqual([]);
  });

  it('handles a single element', () => {
    const items = [makeTask({ id: 1, updatedOn: '2024-01-01T12:00:00Z' })];
    expect(sortTasksByUpdatedOnDesc(items)).toEqual(items);
  });
});

function makeCancelState(): DashboardState {
  const state: DashboardState = {
    ...initialDashboardState,
    columns: {
      ...initialDashboardState.columns,
      TODO: {
        ...initialDashboardState.columns.TODO,
        items: [
          makeTask({ id: 1, name: 'Alpha', status: 'TODO' }),
          makeTask({ id: 2, name: 'Beta', status: 'TODO' }),
          makeTask({ id: 3, name: 'Gamma', status: 'TODO' }),
        ],
      },
    },
  };
  return state;
}

describe('cancelTask', () => {
  it('optimistically removes the task from its column and sets cancel loading', () => {
    const state = makeCancelState();
    const task = state.columns.TODO.items[1];

    const next = tasksDashboardSlice.reducer(
      state,
      cancelTask({ taskId: task.id, status: TaskStatus.TODO, task }),
    );

    expect(next.columns.TODO.items.map((t) => t.id)).toEqual([1, 3]);
    expect(next.cancel.cancelLoading).toBe(true);
    expect(next.cancel.error).toBeNull();
    expect(next.cancel.targetStatus).toBe('TODO');
    expect(next.cancel.rollbackTask).toEqual(task);
    expect(next.cancel.rollbackIndex).toBe(1);
    expect(next.cancel.rollbackSourceStatus).toBe('TODO');
  });

  it('does nothing when the task is not in the column', () => {
    const state = makeCancelState();
    const missing = makeTask({ id: 999, status: 'TODO' });

    const next = tasksDashboardSlice.reducer(
      state,
      cancelTask({ taskId: 999, status: TaskStatus.TODO, task: missing }),
    );

    expect(next.columns.TODO.items.map((t) => t.id)).toEqual([1, 2, 3]);
    expect(next.cancel.cancelLoading).toBe(false);
  });
});

describe('cancelTaskSuccess', () => {
  it('clears the cancel loading flag and rollback data', () => {
    const state = makeCancelState();
    const loaded = tasksDashboardSlice.reducer(
      state,
      cancelTask({
        taskId: 2,
        status: TaskStatus.TODO,
        task: state.columns.TODO.items[1],
      }),
    );

    const next = tasksDashboardSlice.reducer(loaded, cancelTaskSuccess());

    expect(next.cancel.cancelLoading).toBe(false);
    expect(next.cancel.error).toBeNull();
    expect(next.cancel.rollbackTask).toBeNull();
    expect(next.cancel.rollbackIndex).toBeNull();
    expect(next.cancel.rollbackSourceStatus).toBeNull();
    expect(next.cancel.targetStatus).toBeNull();
  });
});

describe('cancelTaskFailure', () => {
  it('rolls back the cancelled task to its original column index and sets the error', () => {
    const state = makeCancelState();
    const task = state.columns.TODO.items[1];
    const rolledBack = tasksDashboardSlice.reducer(
      state,
      cancelTask({ taskId: task.id, status: TaskStatus.TODO, task }),
    );

    const next = tasksDashboardSlice.reducer(
      rolledBack,
      cancelTaskFailure({ error: 'Server exploded' }),
    );

    expect(next.columns.TODO.items.map((t) => t.id)).toEqual([1, 2, 3]);
    expect(next.columns.TODO.items[1]).toEqual({ ...task, status: 'TODO' });
    expect(next.cancel.cancelLoading).toBe(false);
    expect(next.cancel.error).toBe('Server exploded');

    expect(next.cancel.targetStatus).toBe('TODO');
    expect(next.cancel.rollbackTask).toBeNull();
    expect(next.cancel.rollbackIndex).toBeNull();
    expect(next.cancel.rollbackSourceStatus).toBeNull();
  });

  it('exposes state through slice selectors', () => {
    const base: DashboardState = {
      ...initialDashboardState,
      drag: { ...initialDashboardState.drag, draggingTaskId: 7 },
      cancel: {
        ...initialDashboardState.cancel,
        cancelLoading: true,
        cancelTaskId: 9,
      },
    };
    const root = { [tasksDashboardSlice.name]: base };

    expect(tasksDashboardSlice.selectors.columns(root)).toBe(base.columns);
    expect(tasksDashboardSlice.selectors.drag(root)).toBe(base.drag);
    expect(tasksDashboardSlice.selectors.move(root)).toBe(base.move);
    expect(tasksDashboardSlice.selectors.cancel(root)).toBe(base.cancel);
    expect(tasksDashboardSlice.selectors.viewTask(root)).toBe(base.viewTask);
    expect(tasksDashboardSlice.selectors.editTask(root)).toBe(base.editTask);
    expect(tasksDashboardSlice.selectors.draggingTaskId(root)).toBe(7);
    expect(tasksDashboardSlice.selectors.cancelLoading(root)).toBe(true);
    expect(tasksDashboardSlice.selectors.cancelTaskId(root)).toBe(9);
  });
});
