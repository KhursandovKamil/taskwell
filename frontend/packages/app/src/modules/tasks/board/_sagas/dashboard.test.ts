import { handleCancelTask } from '@modules/tasks/board/_sagas/dashboard';
import { dashboardSlice } from '@modules/tasks/board/_slices';
import type { TaskListDTO } from '@modules/tasks/board/_types';
import { TaskStatus } from '@modules/tasks/_types';
import { apiClient } from '@api/client';

jest.mock('@api/client', () => ({
  apiClient: { put: jest.fn() },
}));

const putMock = apiClient.put as jest.Mock;

const task: TaskListDTO = {
  id: 7,
  name: 'Write spec',
  description: 'Draft the spec',
  status: 'TODO',
  createdOn: '2024-01-01T00:00:00Z',
  updatedOn: '2024-01-01T00:00:00Z',
};

const action = dashboardSlice.actions.cancelTask({
  taskId: task.id,
  status: TaskStatus.TODO,
  task,
});

beforeEach(() => {
  putMock.mockReset();
  putMock.mockResolvedValue({});
});

function takeCallEffect(gen: Generator) {
  const result = gen.next();
  expect(result.done).toBe(false);
  expect(result.value.type).toBe('CALL');
  return result.value;
}

describe('handleCancelTask', () => {
  it('calls PUT /api/tasks/{id} with status=CANCELLED, then confirms and refetches the source column', () => {
    const gen = handleCancelTask(action);
    const callEffect = takeCallEffect(gen);

    const apiPromise = callEffect.payload.fn();
    expect(putMock).toHaveBeenCalledTimes(1);
    expect(putMock).toHaveBeenCalledWith('/api/tasks/7', {
      name: 'Write spec',
      description: 'Draft the spec',
      status: 'CANCELLED',
      checklistItems: null,
    });

    const successPut = gen.next(apiPromise).value;
    expect(successPut.type).toBe('PUT');
    expect(successPut.payload.action).toEqual(
      dashboardSlice.actions.cancelTaskSuccess(),
    );

    const refetchPut = gen.next().value;
    expect(refetchPut.type).toBe('PUT');
    expect(refetchPut.payload.action).toEqual(
      dashboardSlice.actions.loadColumnTasks({
        status: TaskStatus.TODO,
        page: 1,
        size: 20,
      }),
    );

    expect(gen.next().done).toBe(true);
  });

  it('dispatches cancelTaskFailure with the error when the API call fails', () => {
    putMock.mockRejectedValue(new Error('boom'));

    const gen = handleCancelTask(action);
    const callEffect = takeCallEffect(gen);
    // Invoke the API function (triggers the rejection) and swallow it so it
    // does not become an unhandled promise rejection in the test run.
    void callEffect.payload.fn().catch(() => {});

    const failurePut = gen.throw(new Error('boom')).value;
    expect(failurePut.type).toBe('PUT');
    expect(failurePut.payload.action).toEqual(
      dashboardSlice.actions.cancelTaskFailure({ error: 'boom' }),
    );

    expect(gen.next().done).toBe(true);
  });
});
