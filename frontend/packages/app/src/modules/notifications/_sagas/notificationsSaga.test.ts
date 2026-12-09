import { runSaga } from 'redux-saga';
import { takeLatest } from 'redux-saga/effects';
import {
  handleFetchNotifications,
  notificationsSaga,
} from './notificationsSaga';
import { notificationsSlice } from '@modules/notifications/_slices';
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

const notification = {
  id: 1,
  entityType: 'task',
  entityId: 42,
  isRead: false,
  insertedOn: '2026-12-01T08:00:00Z',
  updatedOn: '2026-12-01T08:00:00Z',
  title: 'Task name',
  message: 'Task description',
  url: '/api/tasks/42',
};

describe('notifications saga', () => {
  describe('handleFetchNotifications', () => {
    it('calls GET /api/notifications with page converted to 0-based and dispatches success', async () => {
      getMock.mockResolvedValue({
        data: { content: [notification], totalElements: 1 },
      });

      await runSaga(
        { dispatch: mockDispatch, getState: mockGetState },
        handleFetchNotifications,
        notificationsSlice.actions.fetchNotifications({
          isRead: null,
          page: 2,
          size: 50,
        }),
      ).toPromise();

      expect(getMock).toHaveBeenCalledTimes(1);
      const [url, config] = getMock.mock.calls[0];
      expect(url).toBe('/api/notifications');
      const params = config.params as URLSearchParams;
      expect(params.get('page')).toBe('1');
      expect(params.get('size')).toBe('50');
      expect(params.get('readStatus')).toBeNull();

      expect(dispatched).toContainEqual(
        expect.objectContaining({
          type: notificationsSlice.actions.fetchNotificationsSuccess({
            items: [notification],
            total: 1,
          }).type,
          payload: { items: [notification], total: 1 },
        }),
      );
    });

    it('sends readStatus READ/UNREAD when filtered', async () => {
      getMock.mockResolvedValue({ data: { content: [], totalElements: 0 } });

      await runSaga(
        { dispatch: mockDispatch, getState: mockGetState },
        handleFetchNotifications,
        notificationsSlice.actions.fetchNotifications({
          isRead: true,
          page: 1,
          size: 20,
        }),
      ).toPromise();

      const [, config] = getMock.mock.calls[0];
      const params = config.params as URLSearchParams;
      expect(params.get('page')).toBe('0');
      expect(params.get('readStatus')).toBe('READ');
    });

    it('omits readStatus when null', async () => {
      getMock.mockResolvedValue({ data: { content: [], totalElements: 0 } });

      await runSaga(
        { dispatch: mockDispatch, getState: mockGetState },
        handleFetchNotifications,
        notificationsSlice.actions.fetchNotifications({
          isRead: null,
          page: 1,
          size: 20,
        }),
      ).toPromise();

      const [, config] = getMock.mock.calls[0];
      const params = config.params as URLSearchParams;
      expect(params.get('readStatus')).toBeNull();
    });

    it('dispatches failure on API error', async () => {
      getMock.mockRejectedValue(new Error('Gateway down'));

      await runSaga(
        { dispatch: mockDispatch, getState: mockGetState },
        handleFetchNotifications,
        notificationsSlice.actions.fetchNotifications({
          isRead: null,
          page: 1,
          size: 20,
        }),
      ).toPromise();

      expect(dispatched).toContainEqual(
        expect.objectContaining({
          type: notificationsSlice.actions.fetchNotificationsFailure(
            'Gateway down',
          ).type,
          payload: 'Gateway down',
        }),
      );
    });
  });

  describe('notificationsSaga', () => {
    it('registers takeLatest for fetchNotifications', () => {
      const gen = notificationsSaga();
      const first = gen.next();
      expect(first.value).toEqual(
        takeLatest(
          notificationsSlice.actions.fetchNotifications.type,
          handleFetchNotifications,
        ),
      );
    });
  });
});
