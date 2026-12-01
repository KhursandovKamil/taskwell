import notificationsReducer, {
  addNotification,
  deleteNotification,
  deleteNotifications,
  fetchNotificationsFailure,
  fetchNotificationsSuccess,
  markAsRead,
  markAsUnread,
  markBulkAsRead,
  markBulkAsUnread,
  setFilters,
  wsError,
} from './notificationsSlice';
import type { NotificationDTO } from '@modules/notifications/_types';

const dto = (overrides: Partial<NotificationDTO> = {}): NotificationDTO => ({
  id: 1,
  entityType: 'task',
  entityId: 42,
  isRead: false,
  insertedOn: '2026-12-01T08:00:00Z',
  updatedOn: '2026-12-01T08:00:00Z',
  title: 'Task name',
  message: 'Task description',
  url: '/api/tasks/42',
  ...overrides,
});

describe('notifications slice', () => {
  it('has the expected initial state', () => {
    expect(notificationsReducer(undefined, { type: '@@init' })).toEqual({
      items: [],
      pagination: { page: 1, size: 20, total: 0 },
      filters: { isRead: null, page: 1, size: 20 },
      loading: false,
      error: null,
      unreadCount: 0,
    });
  });

  it('fetchNotificationsSuccess sets items, total and unread count', () => {
    const state = notificationsReducer(
      undefined,
      fetchNotificationsSuccess({ items: [dto(), dto({ id: 2, isRead: true })], total: 2 }),
    );
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.items).toHaveLength(2);
    expect(state.pagination.total).toBe(2);
    expect(state.unreadCount).toBe(1);
  });

  it('fetchNotificationsFailure sets loading false and error', () => {
    const state = notificationsReducer(
      { ...undefined as any, loading: true } as any,
      fetchNotificationsFailure('Down'),
    );
    expect(state.loading).toBe(false);
    expect(state.error).toBe('Down');
  });

  it('markAsRead marks a single notification read and decrements unread count', () => {
    const initial = notificationsReducer(
      undefined,
      fetchNotificationsSuccess({ items: [dto(), dto({ id: 2, isRead: false })], total: 2 }),
    );
    expect(initial.unreadCount).toBe(2);

    const state = notificationsReducer(initial, markAsRead(1));
    const item = state.items.find((i) => i.id === 1);
    expect(item?.isRead).toBe(true);
    expect(state.unreadCount).toBe(1);
  });

  it('markAsRead on an already read notification changes nothing', () => {
    const initial = notificationsReducer(
      undefined,
      fetchNotificationsSuccess({ items: [dto({ id: 1, isRead: true })], total: 1 }),
    );
    const state = notificationsReducer(initial, markAsRead(1));
    expect(state.unreadCount).toBe(0);
    expect(state.items[0].isRead).toBe(true);
  });

  it('markAsUnread marks a single notification unread and increments unread count', () => {
    const initial = notificationsReducer(
      undefined,
      fetchNotificationsSuccess({ items: [dto({ id: 1, isRead: true })], total: 1 }),
    );
    const state = notificationsReducer(initial, markAsUnread(1));
    expect(state.items[0].isRead).toBe(false);
    expect(state.unreadCount).toBe(1);
  });

  it('markBulkAsRead marks only unread matches', () => {
    const initial = notificationsReducer(
      undefined,
      fetchNotificationsSuccess({
        items: [dto({ id: 1, isRead: false }), dto({ id: 2, isRead: true }), dto({ id: 3, isRead: false })],
        total: 3,
      }),
    );
    expect(initial.unreadCount).toBe(2);

    const state = notificationsReducer(initial, markBulkAsRead([1, 2, 3]));
    expect(state.items.every((i) => i.isRead)).toBe(true);
    expect(state.unreadCount).toBe(0);
  });

  it('markBulkAsUnread marks only read matches', () => {
    const initial = notificationsReducer(
      undefined,
      fetchNotificationsSuccess({
        items: [dto({ id: 1, isRead: true }), dto({ id: 2, isRead: false }), dto({ id: 3, isRead: true })],
        total: 3,
      }),
    );
    expect(initial.unreadCount).toBe(1);

    const state = notificationsReducer(initial, markBulkAsUnread([1, 2, 3]));
    expect(state.items.every((i) => !i.isRead)).toBe(true);
    expect(state.unreadCount).toBe(3);
  });

  it('deleteNotification removes the item and adjusts unread count', () => {
    const initial = notificationsReducer(
      undefined,
      fetchNotificationsSuccess({ items: [dto({ id: 1, isRead: false }), dto({ id: 2, isRead: true })], total: 2 }),
    );
    expect(initial.unreadCount).toBe(1);

    const state = notificationsReducer(initial, deleteNotification(1));
    expect(state.items).toHaveLength(1);
    expect(state.items[0].id).toBe(2);
    expect(state.unreadCount).toBe(0);
  });

  it('deleteNotification with unknown id is a no-op', () => {
    const initial = notificationsReducer(
      undefined,
      fetchNotificationsSuccess({ items: [dto()], total: 1 }),
    );
    const state = notificationsReducer(initial, deleteNotification(999));
    expect(state).toBe(initial);
  });

  it('deleteNotifications removes bulk items and adjusts unread count', () => {
    const initial = notificationsReducer(
      undefined,
      fetchNotificationsSuccess({
        items: [dto({ id: 1, isRead: false }), dto({ id: 2, isRead: false }), dto({ id: 3, isRead: true })],
        total: 3,
      }),
    );
    expect(initial.unreadCount).toBe(2);

    const state = notificationsReducer(initial, deleteNotifications([1, 3]));
    expect(state.items).toHaveLength(1);
    expect(state.items[0].id).toBe(2);
    expect(state.unreadCount).toBe(1);
  });

  it('addNotification prepends and increments unread count for unread items', () => {
    const initial = notificationsReducer(
      undefined,
      fetchNotificationsSuccess({ items: [dto({ id: 2 })], total: 1 }),
    );
    const state = notificationsReducer(initial, addNotification(dto({ id: 1, isRead: false })));
    expect(state.items.map((i) => i.id)).toEqual([1, 2]);
    expect(state.unreadCount).toBe(2);
  });

  it('addNotification does not increment unread count for read items', () => {
    const initial = notificationsReducer(
      undefined,
      fetchNotificationsSuccess({ items: [], total: 0 }),
    );
    const state = notificationsReducer(initial, addNotification(dto({ id: 1, isRead: true })));
    expect(state.items).toHaveLength(1);
    expect(state.unreadCount).toBe(0);
  });

  it('addNotification ignores duplicates by id', () => {
    const initial = notificationsReducer(
      undefined,
      fetchNotificationsSuccess({ items: [dto({ id: 1 })], total: 1 }),
    );
    const state = notificationsReducer(initial, addNotification(dto({ id: 1 })));
    expect(state.items).toHaveLength(1);
    expect(state.unreadCount).toBe(1);
  });

  it('setFilters merges partial filters', () => {
    const state = notificationsReducer(
      undefined,
      setFilters({ isRead: true }),
    );
    expect(state.filters).toEqual({ isRead: true, page: 1, size: 20 });
  });

  it('wsError sets the error', () => {
    const state = notificationsReducer(undefined, wsError('Socket closed'));
    expect(state.error).toBe('Socket closed');
  });
});
