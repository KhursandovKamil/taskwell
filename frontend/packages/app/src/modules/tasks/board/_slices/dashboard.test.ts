import { tasksDashboardSlice } from '@modules/tasks/board/_slices';
import {
  sortTasksByUpdatedOnDesc,
  initialDashboardState,
} from '@modules/tasks/board/_slices/dashboard';
import type { TaskListDTO } from '@modules/tasks/board/_types';
import { TaskStatus } from '@modules/tasks/_types';
import type { DashboardState } from '@modules/tasks/board/_slices/dashboard';

const { deleteTask, deleteTaskSuccess, deleteTaskFailure } =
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

describe('initialDashboardState', () => {
  it('has exactly the TODO, IN_PROGRESS and DONE columns', () => {
    expect(Object.keys(initialDashboardState.columns).sort()).toEqual([
      'DONE',
      'IN_PROGRESS',
      'TODO',
    ]);
  });
});

function makeDeleteState(): DashboardState {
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

describe('deleteTask', () => {
  it('optimistically removes the task from its column and sets delete loading', () => {
    const state = makeDeleteState();
    const task = state.columns.TODO.items[1];

    const next = tasksDashboardSlice.reducer(
      state,
      deleteTask({ taskId: task.id, status: TaskStatus.TODO, task }),
    );

    expect(next.columns.TODO.items.map((t) => t.id)).toEqual([1, 3]);
    expect(next.deletion.deleteLoading).toBe(true);
    expect(next.deletion.error).toBeNull();
    expect(next.deletion.targetStatus).toBe('TODO');
    expect(next.deletion.rollbackTask).toEqual(task);
    expect(next.deletion.rollbackIndex).toBe(1);
    expect(next.deletion.rollbackSourceStatus).toBe('TODO');
  });

  it('does nothing when the task is not in the column', () => {
    const state = makeDeleteState();
    const missing = makeTask({ id: 999, status: 'TODO' });

    const next = tasksDashboardSlice.reducer(
      state,
      deleteTask({ taskId: 999, status: TaskStatus.TODO, task: missing }),
    );

    expect(next.columns.TODO.items.map((t) => t.id)).toEqual([1, 2, 3]);
    expect(next.deletion.deleteLoading).toBe(false);
  });
});

describe('deleteTaskSuccess', () => {
  it('clears the delete loading flag and rollback data', () => {
    const state = makeDeleteState();
    const loaded = tasksDashboardSlice.reducer(
      state,
      deleteTask({
        taskId: 2,
        status: TaskStatus.TODO,
        task: state.columns.TODO.items[1],
      }),
    );

    const next = tasksDashboardSlice.reducer(loaded, deleteTaskSuccess());

    expect(next.deletion.deleteLoading).toBe(false);
    expect(next.deletion.error).toBeNull();
    expect(next.deletion.rollbackTask).toBeNull();
    expect(next.deletion.rollbackIndex).toBeNull();
    expect(next.deletion.rollbackSourceStatus).toBeNull();
    expect(next.deletion.targetStatus).toBeNull();
  });
});

describe('deleteTaskFailure', () => {
  it('rolls back the deleted task to its original column index and sets the error', () => {
    const state = makeDeleteState();
    const task = state.columns.TODO.items[1];
    const rolledBack = tasksDashboardSlice.reducer(
      state,
      deleteTask({ taskId: task.id, status: TaskStatus.TODO, task }),
    );

    const next = tasksDashboardSlice.reducer(
      rolledBack,
      deleteTaskFailure({ error: 'Server exploded' }),
    );

    expect(next.columns.TODO.items.map((t) => t.id)).toEqual([1, 2, 3]);
    expect(next.columns.TODO.items[1]).toEqual({ ...task, status: 'TODO' });
    expect(next.deletion.deleteLoading).toBe(false);
    expect(next.deletion.error).toBe('Server exploded');

    expect(next.deletion.targetStatus).toBe('TODO');
    expect(next.deletion.rollbackTask).toBeNull();
    expect(next.deletion.rollbackIndex).toBeNull();
    expect(next.deletion.rollbackSourceStatus).toBeNull();
  });

  it('exposes state through slice selectors', () => {
    const base: DashboardState = {
      ...initialDashboardState,
      drag: { ...initialDashboardState.drag, draggingTaskId: 7 },
      deletion: {
        ...initialDashboardState.deletion,
        deleteLoading: true,
        deleteTaskId: 9,
      },
    };
    const root = { [tasksDashboardSlice.name]: base };

    expect(tasksDashboardSlice.selectors.columns(root)).toBe(base.columns);
    expect(tasksDashboardSlice.selectors.drag(root)).toBe(base.drag);
    expect(tasksDashboardSlice.selectors.move(root)).toBe(base.move);
    expect(tasksDashboardSlice.selectors.deletion(root)).toBe(base.deletion);
    expect(tasksDashboardSlice.selectors.viewTask(root)).toBe(base.viewTask);
    expect(tasksDashboardSlice.selectors.editTask(root)).toBe(base.editTask);
    expect(tasksDashboardSlice.selectors.draggingTaskId(root)).toBe(7);
    expect(tasksDashboardSlice.selectors.deleteLoading(root)).toBe(true);
    expect(tasksDashboardSlice.selectors.deleteTaskId(root)).toBe(9);
  });
});
