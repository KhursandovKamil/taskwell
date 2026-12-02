import { apiClient } from '@api/client';
import {
  deleteNotifications,
  fetchNotifications,
  markNotificationRead,
  markNotificationsRead,
  markNotificationsUnread,
} from '@modules/notifications/_api';

jest.mock('@api/client', () => ({
  apiClient: { get: jest.fn(), patch: jest.fn() },
}));

const getMock = apiClient.get as jest.Mock;
const patchMock = apiClient.patch as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  getMock.mockReset();
  patchMock.mockReset();
});

describe('notifications API client', () => {
  it('fetchNotifications calls GET /api/notifications with 0-based page and size', async () => {
    getMock.mockResolvedValue({ data: { content: [], totalElements: 0 } });

    await fetchNotifications({ isRead: false, page: 2, size: 50 });

    expect(getMock).toHaveBeenCalledTimes(1);
    const [url, config] = getMock.mock.calls[0];
    expect(url).toBe('/api/notifications');
    const params = config.params as URLSearchParams;
    expect(params.get('page')).toBe('1');
    expect(params.get('size')).toBe('50');
    expect(params.get('isRead')).toBe('false');
  });

  it('fetchNotifications omits isRead when null', async () => {
    getMock.mockResolvedValue({ data: { content: [], totalElements: 0 } });

    await fetchNotifications({ isRead: null, page: 1, size: 20 });

    const [, config] = getMock.mock.calls[0];
    const params = config.params as URLSearchParams;
    expect(params.get('page')).toBe('0');
    expect(params.get('isRead')).toBeNull();
  });

  it('markNotificationRead calls PATCH /api/notifications/{id}/read', async () => {
    patchMock.mockResolvedValue({} as any);

    await markNotificationRead(7);

    expect(patchMock).toHaveBeenCalledTimes(1);
    expect(patchMock).toHaveBeenCalledWith('/api/notifications/7/read');
  });

  it('markNotificationsRead calls PATCH bulk/read with { ids }', async () => {
    patchMock.mockResolvedValue({} as any);

    await markNotificationsRead([1, 2, 3]);

    expect(patchMock).toHaveBeenCalledTimes(1);
    expect(patchMock).toHaveBeenCalledWith('/api/notifications/bulk/read', {
      ids: [1, 2, 3],
    });
  });

  it('markNotificationsUnread calls PATCH bulk/unread with { ids }', async () => {
    patchMock.mockResolvedValue({} as any);

    await markNotificationsUnread([1, 2]);

    expect(patchMock).toHaveBeenCalledTimes(1);
    expect(patchMock).toHaveBeenCalledWith('/api/notifications/bulk/unread', {
      ids: [1, 2],
    });
  });

  it('deleteNotifications calls PATCH bulk/delete with { ids }', async () => {
    patchMock.mockResolvedValue({} as any);

    await deleteNotifications([5]);

    expect(patchMock).toHaveBeenCalledTimes(1);
    expect(patchMock).toHaveBeenCalledWith('/api/notifications/bulk/delete', {
      ids: [5],
    });
  });
});
