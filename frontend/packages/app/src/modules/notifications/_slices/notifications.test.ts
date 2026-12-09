import type { NotificationEvent } from '@modules/notifications/_types';
import { notificationsSlice } from '@modules/notifications/_slices';

const dto = (
  overrides: Partial<NotificationEvent> = {},
): NotificationEvent => ({
  entityType: 'task',
  entityId: 42,
  isRead: false,
  ...overrides,
});

describe('notifications slice', () => {
  it('has the expected initial state', () => {
    expect(notificationsSlice.reducer(undefined, { type: '@@init' })).toEqual({
      items: [],
      pagination: { page: 1, size: 20, total: 0 },
      filters: { isRead: null, page: 1, size: 20 },
      loading: false,
      error: null,
      unreadCount: 0,
    });
  });

  it('fetchNotificationsSuccess sets items, total and unread count', () => {
    const state = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [dto(), dto({ entityId: 2, isRead: true })],
        total: 2,
      }),
    );
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.items).toHaveLength(2);
    expect(state.pagination.total).toBe(2);
    expect(state.unreadCount).toBe(1);
  });

  it('fetchNotificationsFailure sets loading false and error', () => {
    const state = notificationsSlice.reducer(
      { ...(undefined as any), loading: true } as any,
      notificationsSlice.actions.fetchNotificationsFailure('Down'),
    );
    expect(state.loading).toBe(false);
    expect(state.error).toBe('Down');
  });

  it('markAsRead marks a single notification read and decrements unread count', () => {
    const initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [dto(), dto({ entityId: 2, isRead: false })],
        total: 2,
      }),
    );
    expect(initial.unreadCount).toBe(2);

    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.markAsRead(1),
    );
    const item = state.items.find((i) => i.entityId === 1);
    expect(item?.isRead).toBe(true);
    expect(state.unreadCount).toBe(1);
  });

  it('markAsRead on an already read notification changes nothing', () => {
    const initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [dto({ entityId: 1, isRead: true })],
        total: 1,
      }),
    );
    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.markAsRead(1),
    );
    expect(state.unreadCount).toBe(0);
    expect(state.items[0].isRead).toBe(true);
  });

  it('markAsUnread marks a single notification unread and increments unread count', () => {
    const initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [dto({ entityId: 1, isRead: true })],
        total: 1,
      }),
    );
    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.markAsUnread(1),
    );
    expect(state.items[0].isRead).toBe(false);
    expect(state.unreadCount).toBe(1);
  });

  it('markBulkAsRead marks only unread matches', () => {
    const initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [
          dto({ entityId: 1, isRead: false }),
          dto({ entityId: 2, isRead: true }),
          dto({ entityId: 3, isRead: false }),
        ],
        total: 3,
      }),
    );
    expect(initial.unreadCount).toBe(2);

    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.markBulkAsRead([1, 2, 3]),
    );
    expect(state.items.every((i) => i.isRead)).toBe(true);
    expect(state.unreadCount).toBe(0);
  });

  it('markBulkAsUnread marks only read matches', () => {
    const initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [
          dto({ entityId: 1, isRead: true }),
          dto({ entityId: 2, isRead: false }),
          dto({ entityId: 3, isRead: true }),
        ],
        total: 3,
      }),
    );
    expect(initial.unreadCount).toBe(1);

    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.markBulkAsUnread([1, 2, 3]),
    );
    expect(state.items.every((i) => !i.isRead)).toBe(true);
    expect(state.unreadCount).toBe(3);
  });

  it('deleteNotification removes the item and adjusts unread count', () => {
    const initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [
          dto({ entityId: 1, isRead: false }),
          dto({ entityId: 2, isRead: true }),
        ],
        total: 2,
      }),
    );
    expect(initial.unreadCount).toBe(1);

    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.deleteNotification(1),
    );
    expect(state.items).toHaveLength(1);
    expect(state.items[0].entityId).toBe(2);
    expect(state.unreadCount).toBe(0);
  });

  it('deleteNotification with unknown entityId is a no-op', () => {
    const initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [dto()],
        total: 1,
      }),
    );
    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.deleteNotification(999),
    );
    expect(state).toBe(initial);
  });

  it('deleteNotifications removes bulk items and adjusts unread count', () => {
    const initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [
          dto({ entityId: 1, isRead: false }),
          dto({ entityId: 2, isRead: false }),
          dto({ entityId: 3, isRead: true }),
        ],
        total: 3,
      }),
    );
    expect(initial.unreadCount).toBe(2);

    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.deleteNotifications([1, 3]),
    );
    expect(state.items).toHaveLength(1);
    expect(state.items[0].entityId).toBe(2);
    expect(state.unreadCount).toBe(1);
  });

  it('addNotification prepends and increments unread count for unread items', () => {
    const initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [dto({ entityId: 2 })],
        total: 1,
      }),
    );
    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.addNotification(
        dto({ entityId: 1, isRead: false }),
      ),
    );
    expect(state.items.map((i) => i.entityId)).toEqual([1, 2]);
    expect(state.unreadCount).toBe(2);
  });

  it('addNotification does not increment unread count for read items', () => {
    const initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [],
        total: 0,
      }),
    );
    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.addNotification(
        dto({ entityId: 1, isRead: true }),
      ),
    );
    expect(state.items).toHaveLength(1);
    expect(state.unreadCount).toBe(0);
  });

  it('addNotification ignores duplicates by entityId', () => {
    const initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [dto({ entityId: 1 })],
        total: 1,
      }),
    );
    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.addNotification(dto({ entityId: 1 })),
    );
    expect(state.items).toHaveLength(1);
    expect(state.unreadCount).toBe(1);
  });

  it('setFilters merges partial filters', () => {
    const state = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.setFilters({ isRead: true }),
    );
    expect(state.filters).toEqual({ isRead: true, page: 1, size: 20 });
  });

  it('exposes state through slice selectors', () => {
    const state = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.setUnreadCount(4),
    );
    const root = { [notificationsSlice.name]: state };

    expect(notificationsSlice.selectors.items(root)).toEqual([]);
    expect(notificationsSlice.selectors.pagination(root)).toBe(
      state.pagination,
    );
    expect(notificationsSlice.selectors.filters(root)).toBe(state.filters);
    expect(notificationsSlice.selectors.loading(root)).toBe(false);
    expect(notificationsSlice.selectors.error(root)).toBeNull();
    expect(notificationsSlice.selectors.unreadCount(root)).toBe(4);
  });
});
