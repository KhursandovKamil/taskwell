import { runSaga } from 'redux-saga';
import { handleFetchTasks, handleFetchTaskById } from './tasks';
import { tasksSlice } from '@modules/tasks/_slices';
import { apiClient } from '@api/client';

jest.mock('@api/client', () => ({
  apiClient: { get: jest.fn() },
}));

const getMock = apiClient.get as jest.Mock;

const dispatched: any[] = [];

const mockDispatch = (action: any) => {
  dispatched.push(action);
};

const mockGetState = () => ({});

beforeEach(() => {
  jest.clearAllMocks();
  dispatched.length = 0;
  getMock.mockReset();
});

describe('tasks saga', () => {
  describe('handleFetchTasks', () => {
    it('dispatches fetchTasksSuccess on successful API response', async () => {
      getMock.mockResolvedValue({
        data: {
          content: [
            {
              id: 1,
              name: 'Task 1',
              description: '',
              status: 'TODO',
              insertedOn: '2024-01-01T00:00:00Z',
              updatedOn: '2024-01-01T00:00:00Z',
            },
          ],
          totalElements: 1,
        },
      });

      await runSaga(
        { dispatch: mockDispatch, getState: mockGetState },
        handleFetchTasks,
        tasksSlice.actions.fetchTasks({
          page: 1,
          size: 20,
          sort: null,
          name: null,
          status: null,
          insertedOn: null,
        }),
      ).toPromise();

      expect(getMock).toHaveBeenCalledTimes(1);
      expect(dispatched).toContainEqual(
        expect.objectContaining({
          payload: {
            items: [
              {
                id: 1,
                name: 'Task 1',
                description: '',
                status: 'TODO',
                insertedOn: '2024-01-01T00:00:00Z',
                updatedOn: '2024-01-01T00:00:00Z',
              },
            ],
            total: 1,
          },
          type: tasksSlice.actions.fetchTasksSuccess({
            items: [
              {
                id: 1,
                name: 'Task 1',
                description: '',
                status: 'TODO',
                insertedOn: '2024-01-01T00:00:00Z',
                updatedOn: '2024-01-01T00:00:00Z',
              },
            ],
            total: 1,
          }).type,
        }),
      );
    });

    it('dispatches fetchTasksFailure on API error', async () => {
      getMock.mockRejectedValue(new Error('Network error'));

      await runSaga(
        { dispatch: mockDispatch, getState: mockGetState },
        handleFetchTasks,
        tasksSlice.actions.fetchTasks({
          page: 1,
          size: 20,
          sort: null,
          name: null,
          status: null,
          insertedOn: null,
        }),
      ).toPromise();

      expect(dispatched).toContainEqual(
        expect.objectContaining({
          payload: 'Network error',
          type: tasksSlice.actions.fetchTasksFailure('Network error').type,
        }),
      );
    });
  });

  describe('handleFetchTaskById', () => {
    it('dispatches fetchTaskByIdSuccess on successful API response', async () => {
      const task = {
        id: 1,
        name: 'Task 1',
        description: '',
        status: 'TODO',
        insertedOn: '2024-01-01T00:00:00Z',
        updatedOn: '2024-01-01T00:00:00Z',
        checklistItems: [],
      };
      getMock.mockResolvedValue({ data: task });

      await runSaga(
        { dispatch: mockDispatch, getState: mockGetState },
        handleFetchTaskById,
        tasksSlice.actions.fetchTaskById({ id: 1 }),
      ).toPromise();

      expect(getMock).toHaveBeenCalledTimes(1);
      expect(getMock).toHaveBeenCalledWith('/api/tasks/1');
      expect(dispatched).toContainEqual(
        expect.objectContaining({
          payload: task,
          type: tasksSlice.actions.fetchTaskByIdSuccess(task).type,
        }),
      );
    });

    it('dispatches fetchTaskByIdFailure on API error', async () => {
      getMock.mockRejectedValue(new Error('Not found'));

      await runSaga(
        { dispatch: mockDispatch, getState: mockGetState },
        handleFetchTaskById,
        tasksSlice.actions.fetchTaskById({ id: 999 }),
      ).toPromise();

      expect(dispatched).toContainEqual(
        expect.objectContaining({
          payload: 'Not found',
          type: tasksSlice.actions.fetchTaskByIdFailure('Not found').type,
        }),
      );
    });
  });
});
