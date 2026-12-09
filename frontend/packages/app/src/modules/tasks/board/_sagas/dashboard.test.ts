import { handleDeleteTask } from '@modules/tasks/board/_sagas/dashboard';
import { tasksDashboardSlice } from '@modules/tasks/board/_slices';
import type { TaskListDTO } from '@modules/tasks/board/_types';
import { TaskStatus } from '@modules/tasks/_types';
import { apiClient } from '@api/client';

jest.mock('@api/client', () => ({
  apiClient: { delete: jest.fn() },
}));

const deleteMock = apiClient.delete as jest.Mock;

const task: TaskListDTO = {
  id: 7,
  name: 'Write spec',
  description: 'Draft the spec',
  status: 'TODO',
  insertedOn: '2024-01-01T00:00:00Z',
  updatedOn: '2024-01-01T00:00:00Z',
};

const action = tasksDashboardSlice.actions.deleteTask({
  taskId: task.id,
  status: TaskStatus.TODO,
  task,
});

beforeEach(() => {
  deleteMock.mockReset();
  deleteMock.mockResolvedValue({});
});

function takeCallEffect(gen: Generator) {
  const result = gen.next();
  expect(result.done).toBe(false);
  expect(result.value.type).toBe('CALL');
  return result.value;
}

describe('handleDeleteTask', () => {
  it('calls DELETE /api/tasks/{id}, then confirms and refetches the source column', () => {
    const gen = handleDeleteTask(action);
    const callEffect = takeCallEffect(gen);

    const apiPromise = callEffect.payload.fn();
    expect(deleteMock).toHaveBeenCalledTimes(1);
    expect(deleteMock).toHaveBeenCalledWith('/api/tasks/7');

    const successPut = gen.next(apiPromise).value;
    expect(successPut.type).toBe('PUT');
    expect(successPut.payload.action).toEqual(
      tasksDashboardSlice.actions.deleteTaskSuccess(),
    );

    const refetchPut = gen.next().value;
    expect(refetchPut.type).toBe('PUT');
    expect(refetchPut.payload.action).toEqual(
      tasksDashboardSlice.actions.loadColumnTasks({
        status: TaskStatus.TODO,
        page: 1,
        size: 20,
      }),
    );

    expect(gen.next().done).toBe(true);
  });

  it('dispatches deleteTaskFailure with the error when the API call fails', () => {
    deleteMock.mockRejectedValue(new Error('boom'));

    const gen = handleDeleteTask(action);
    const callEffect = takeCallEffect(gen);

    void callEffect.payload.fn().catch(() => {});

    const failurePut = gen.throw(new Error('boom')).value;
    expect(failurePut.type).toBe('PUT');
    expect(failurePut.payload.action).toEqual(
      tasksDashboardSlice.actions.deleteTaskFailure({ error: 'boom' }),
    );

    expect(gen.next().done).toBe(true);
  });
});
