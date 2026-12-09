import type { NotificationEvent } from '@modules/notifications/_types';
import { notificationsSlice } from '@modules/notifications/_slices';

const dto = (
  overrides: Partial<NotificationEvent> = {},
): NotificationEvent => ({
  id: 42,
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

  it('fetchNotificationsSuccess sets items and total without touching unread count', () => {
    const state = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [dto({ id: 1 }), dto({ id: 2, isRead: true })],
        total: 2,
      }),
    );
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.items).toHaveLength(2);
    expect(state.pagination.total).toBe(2);
    expect(state.unreadCount).toBe(0);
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
    let initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [dto({ id: 1 }), dto({ id: 2, isRead: false })],
        total: 2,
      }),
    );
    initial = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.setUnreadCount(2),
    );

    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.markAsRead(1),
    );
    const item = state.items.find((i) => i.id === 1);
    expect(item?.isRead).toBe(true);
    expect(state.unreadCount).toBe(1);
  });

  it('markAsRead on an already read notification changes nothing', () => {
    const initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [dto({ id: 1, isRead: true })],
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
        items: [dto({ id: 1, isRead: true })],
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
    let initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [
          dto({ id: 1, isRead: false }),
          dto({ id: 2, isRead: true }),
          dto({ id: 3, isRead: false }),
        ],
        total: 3,
      }),
    );
    initial = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.setUnreadCount(2),
    );

    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.markBulkAsRead([1, 2, 3]),
    );
    expect(state.items.every((i) => i.isRead)).toBe(true);
    expect(state.unreadCount).toBe(0);
  });

  it('markBulkAsUnread marks only read matches', () => {
    let initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [
          dto({ id: 1, isRead: true }),
          dto({ id: 2, isRead: false }),
          dto({ id: 3, isRead: true }),
        ],
        total: 3,
      }),
    );
    initial = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.setUnreadCount(1),
    );

    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.markBulkAsUnread([1, 2, 3]),
    );
    expect(state.items.every((i) => !i.isRead)).toBe(true);
    expect(state.unreadCount).toBe(3);
  });

  it('deleteNotification removes the item and adjusts unread count', () => {
    let initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [dto({ id: 1, isRead: false }), dto({ id: 2, isRead: true })],
        total: 2,
      }),
    );
    initial = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.setUnreadCount(1),
    );

    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.deleteNotification(1),
    );
    expect(state.items).toHaveLength(1);
    expect(state.items[0].id).toBe(2);
    expect(state.unreadCount).toBe(0);
  });

  it('deleteNotification with unknown id is a no-op', () => {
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
    let initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [
          dto({ id: 1, isRead: false }),
          dto({ id: 2, isRead: false }),
          dto({ id: 3, isRead: true }),
        ],
        total: 3,
      }),
    );
    initial = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.setUnreadCount(2),
    );

    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.deleteNotifications([1, 3]),
    );
    expect(state.items).toHaveLength(1);
    expect(state.items[0].id).toBe(2);
    expect(state.unreadCount).toBe(1);
  });

  it('addNotification prepends and increments unread count for unread items', () => {
    let initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [dto({ id: 2 })],
        total: 1,
      }),
    );
    initial = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.setUnreadCount(1),
    );
    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.addNotification(dto({ id: 1, isRead: false })),
    );
    expect(state.items.map((i) => i.id)).toEqual([1, 2]);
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
      notificationsSlice.actions.addNotification(dto({ id: 1, isRead: true })),
    );
    expect(state.items).toHaveLength(1);
    expect(state.unreadCount).toBe(0);
  });

  it('addNotification ignores duplicates by id', () => {
    let initial = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items: [dto({ id: 1 })],
        total: 1,
      }),
    );
    initial = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.setUnreadCount(1),
    );
    const state = notificationsSlice.reducer(
      initial,
      notificationsSlice.actions.addNotification(dto({ id: 1 })),
    );
    expect(state.items).toHaveLength(1);
    expect(state.pagination.total).toBe(1);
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

describe('notifications slice addNotification under filters', () => {
  const event = (id: number, isRead?: boolean) =>
    ({ ...dto({ isRead }), id }) as NotificationEvent;

  const withFilters = (
    isRead: boolean | null,
    items: NotificationEvent[] = [],
    page = 1,
    size = 20,
  ) => {
    let state = notificationsSlice.reducer(
      undefined,
      notificationsSlice.actions.fetchNotifications({ isRead, page, size }),
    );
    state = notificationsSlice.reducer(
      state,
      notificationsSlice.actions.fetchNotificationsSuccess({
        items,
        total: items.length,
      }),
    );
    return state;
  };

  it('ignores a new unread event on the Read tab but counts it as unread', () => {
    const state = notificationsSlice.reducer(
      withFilters(true, [event(1, true)]),
      notificationsSlice.actions.addNotification(event(2, false)),
    );
    expect(state.items.map((i) => i.id)).toEqual([1]);
    expect(state.pagination.total).toBe(1);
    expect(state.unreadCount).toBe(1);
  });

  it('prepends an unread event on the Unread tab and bumps total', () => {
    const state = notificationsSlice.reducer(
      withFilters(false, [event(1, false)]),
      notificationsSlice.actions.addNotification(event(2, false)),
    );
    expect(state.items.map((i) => i.id)).toEqual([2, 1]);
    expect(state.pagination.total).toBe(2);
  });

  it('prepends on the All tab', () => {
    const state = notificationsSlice.reducer(
      withFilters(null, [event(1, true)]),
      notificationsSlice.actions.addNotification(event(2, false)),
    );
    expect(state.items.map((i) => i.id)).toEqual([2, 1]);
    expect(state.items[0].isRead).toBe(false);
  });

  it('defaults a missing isRead to unread', () => {
    const { isRead: _omit, ...rest } = event(2);
    const state = notificationsSlice.reducer(
      withFilters(null),
      notificationsSlice.actions.addNotification(rest as NotificationEvent),
    );
    expect(state.items[0].isRead).toBe(false);
    expect(state.unreadCount).toBe(1);
  });

  it('keeps page size by dropping the last row', () => {
    const state = notificationsSlice.reducer(
      withFilters(null, [event(1), event(2)], 1, 2),
      notificationsSlice.actions.addNotification(event(3)),
    );
    expect(state.items.map((i) => i.id)).toEqual([3, 1]);
    expect(state.pagination.total).toBe(3);
  });

  it('only bumps total when not on the first page', () => {
    const state = notificationsSlice.reducer(
      withFilters(null, [event(1)], 2),
      notificationsSlice.actions.addNotification(event(2)),
    );
    expect(state.items.map((i) => i.id)).toEqual([1]);
    expect(state.pagination.total).toBe(2);
  });
});
