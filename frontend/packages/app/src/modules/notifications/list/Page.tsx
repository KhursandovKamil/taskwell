import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button, Header, Icon } from '@taskwell/ui';
import { notificationsSlice } from '@modules/notifications/_slices';
import {
  deleteNotifications as deleteNotificationsApi,
  markNotificationRead,
  markNotificationsRead,
  markNotificationsUnread,
} from '@modules/notifications/_api';
import { NotificationCard } from '@modules/notifications/_ui/NotificationCard';
import type { NotificationEvent } from '@modules/notifications/_types';
import { PAGE_SIZE_OPTIONS } from '@consts/pagination';

type FilterValue = boolean | null;

const FILTERS: { value: FilterValue; label: string }[] = [
  { value: null, label: 'All' },
  { value: true, label: 'Read' },
  { value: false, label: 'Unread' },
];

export const NotificationsListPage = () => {
  const dispatch = useDispatch();
  const items = useSelector(notificationsSlice.selectors.items);
  const pagination = useSelector(notificationsSlice.selectors.pagination);
  const filters = useSelector(notificationsSlice.selectors.filters);
  const loading = useSelector(notificationsSlice.selectors.loading);
  const error = useSelector(notificationsSlice.selectors.error);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [localFilter, setLocalFilter] = useState<FilterValue>(filters.isRead);
  const [localPage, setLocalPage] = useState(pagination.page);
  const [localSize, setLocalSize] = useState(pagination.size);

  const totalPages = Math.ceil(pagination.total / localSize) || 1;
  const startIndex =
    pagination.total === 0 ? 0 : (localPage - 1) * localSize + 1;
  const endIndex = Math.min(localPage * localSize, pagination.total);

  useEffect(() => {
    dispatch(
      notificationsSlice.actions.fetchNotifications({
        isRead: localFilter,
        page: localPage,
        size: localSize,
      }),
    );
  }, [dispatch, localFilter, localPage, localSize]);

  const handleFilter = useCallback((value: FilterValue) => {
    setLocalFilter(value);
    setLocalPage(1);
  }, []);

  const handlePage = useCallback((next: number) => {
    setLocalPage(next);
  }, []);

  const handleSizeChange = useCallback(
    (event: React.ChangeEvent<HTMLSelectElement>) => {
      const nextSize = Number(event.target.value);
      if (PAGE_SIZE_OPTIONS.includes(nextSize)) {
        setLocalSize(nextSize);
        setLocalPage(1);
      }
    },
    [],
  );

  const handleSelectChange = useCallback((id: number, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    if (items.length > 0 && selectedIds.size === items.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(items.map((item) => item.id)));
    }
  }, [items, selectedIds.size]);

  const handleToggleRead = async (notification: NotificationEvent) => {
    const next = !notification.isRead;
    if (next) {
      dispatch(notificationsSlice.actions.markAsRead(notification.id));
    } else {
      dispatch(notificationsSlice.actions.markAsUnread(notification.id));
    }

    const promise = next
      ? markNotificationRead(notification.id)
      : markNotificationsUnread([notification.id]);

    try {
      await promise;
    } catch {
      if (next) {
        dispatch(notificationsSlice.actions.markAsUnread(notification.id));
      } else {
        dispatch(notificationsSlice.actions.markBulkAsRead([notification.id]));
      }
    }
  };

  const handleDeleteItem = async (id: number) => {
    dispatch(notificationsSlice.actions.deleteNotification(id));
    try {
      await deleteNotificationsApi([id]);
    } catch {}
    dispatch(
      notificationsSlice.actions.fetchNotifications({
        isRead: localFilter,
        page: localPage,
        size: localSize,
      }),
    );
  };

  const handleBulkAction = async (type: 'read' | 'unread' | 'delete') => {
    const ids = Array.from(selectedIds);
    if (type === 'read') {
      dispatch(notificationsSlice.actions.markBulkAsRead(ids));
    } else if (type === 'unread') {
      dispatch(notificationsSlice.actions.markBulkAsUnread(ids));
    } else {
      dispatch(notificationsSlice.actions.deleteNotifications(ids));
    }

    const promise =
      type === 'read'
        ? markNotificationsRead(ids)
        : type === 'unread'
          ? markNotificationsUnread(ids)
          : deleteNotificationsApi(ids);

    try {
      await promise;
    } catch {
      if (type === 'read') {
        dispatch(notificationsSlice.actions.markBulkAsUnread(ids));
      } else if (type === 'unread') {
        dispatch(notificationsSlice.actions.markBulkAsRead(ids));
      } else {
        dispatch(
          notificationsSlice.actions.fetchNotifications({
            isRead: localFilter,
            page: localPage,
            size: localSize,
          }),
        );
      }
    }

    setSelectedIds(new Set());
    dispatch(
      notificationsSlice.actions.fetchNotifications({
        isRead: localFilter,
        page: localPage,
        size: localSize,
      }),
    );
  };

  const isReadFilter = localFilter;

  return (
    <section
      aria-label="Notifications"
      className="space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Header
          size={2}
          className="text-lg font-semibold text-[var(--ts-color-text)]"
        >
          Notifications
        </Header>
        <span className="text-sm text-[var(--ts-color-text-muted)]">
          Total count: {pagination.total}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--ts-color-border)] pb-2">
        {FILTERS.map((filter) => (
          <Button
            key={String(filter.value)}
            variant={isReadFilter === filter.value ? 'primary' : 'outline'}
            data-testid={`filter-${filter.label.toLowerCase()}`}
            onClick={() => handleFilter(filter.value)}
            className="text-sm"
          >
            {filter.label}
          </Button>
        ))}
      </div>

      {loading && (
        <div
          data-testid="notifications-loading"
          role="status"
        >
          Loading notifications…
        </div>
      )}

      {!loading && error && (
        <div
          data-testid="notifications-error"
          role="alert"
          className="rounded border border-[var(--ts-color-danger)]/50 bg-[var(--ts-color-danger)]/20 p-3 text-sm text-[var(--ts-color-danger)]"
        >
          {error}
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              dispatch(
                notificationsSlice.actions.fetchNotifications({
                  isRead: localFilter,
                  page: localPage,
                  size: localSize,
                }),
              )
            }
            className="ml-3"
          >
            Retry
          </Button>
        </div>
      )}

      {!loading && !error && (
        <>
          {items.length > 0 ? (
            <>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  data-testid="select-all"
                  checked={selectedIds.size === items.length}
                  onChange={handleSelectAll}
                />

                <span className="text-xs text-[var(--ts-color-text-muted)]">
                  Select all
                </span>

                {selectedIds.size > 0 && (
                  <span className="text-xs text-[var(--ts-color-text-muted)]">
                    ({selectedIds.size} selected)
                  </span>
                )}
              </div>

              <div
                data-testid="notifications-list"
                className="space-y-2 mt-3"
              >
                {items.map((notification) => (
                  <div
                    key={notification.id}
                    data-testid={`notification-item-${notification.id}`}
                    className={`flex
                      items-center
                      gap-3
                      p-3
                      border
                      border-[var(--ts-color-border)]
                      rounded
                      bg-[var(--ts-color-surface)]
                      ${notification.isRead ? 'opacity-60' : ''}`}
                  >
                    <input
                      type="checkbox"
                      data-testid={`select-${notification.id}`}
                      checked={selectedIds.has(notification.id)}
                      onChange={(event) =>
                        handleSelectChange(
                          notification.id,
                          event.target.checked,
                        )
                      }
                    />

                    <div className="flex-1 min-w-0">
                      <NotificationCard notification={notification} />
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        data-testid={`toggle-${notification.id}`}
                        onClick={() => handleToggleRead(notification)}
                      >
                        {notification.isRead
                          ? 'Mark as unread'
                          : 'Mark as read'}
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        data-testid={`delete-${notification.id}`}
                        onClick={() => handleDeleteItem(notification.id)}
                      >
                        <Icon
                          name="trash"
                          size={13}
                          aria-hidden="true"
                        />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {selectedIds.size > 0 && (
                <div
                  data-testid="bulk-actions"
                  className="flex items-center gap-2 p-3 border border-[var(--ts-color-border)] rounded bg-[var(--ts-color-muted)]/10"
                >
                  <span className="text-sm font-medium text-[var(--ts-color-text)]">
                    {selectedIds.size} selected
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    data-testid="bulk-mark-read"
                    onClick={() => handleBulkAction('read')}
                  >
                    Mark read
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    data-testid="bulk-mark-unread"
                    onClick={() => handleBulkAction('unread')}
                  >
                    Mark unread
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    data-testid="bulk-delete"
                    onClick={() => handleBulkAction('delete')}
                  >
                    Delete
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    data-testid="bulk-clear"
                    onClick={() => setSelectedIds(new Set())}
                  >
                    Clear
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div
              data-testid="notifications-empty"
              className="text-sm text-[var(--ts-color-text-muted)] py-8"
            >
              No notifications found.
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[var(--ts-color-border)]">
            <div className="text-sm text-[var(--ts-color-text-muted)]">
              Showing <b>{startIndex}</b> to <b>{endIndex}</b> of{' '}
              <b>{pagination.total}</b> notifications
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                data-testid="prev-page"
                disabled={localPage === 1}
                onClick={() => handlePage(localPage - 1)}
              >
                <Icon
                  name="chevron-left"
                  size={13}
                  className="mr-1"
                  aria-hidden="true"
                />
                Prev
              </Button>

              <select
                data-testid="page-size-select"
                value={localSize}
                onChange={handleSizeChange}
                className="form-select w-[90px]"
              >
                {PAGE_SIZE_OPTIONS.map((option) => (
                  <option
                    key={option}
                    value={option}
                  >
                    {option}
                  </option>
                ))}
              </select>

              <span className="text-sm text-[var(--ts-color-text-muted)]">
                page {localPage} of {totalPages}
              </span>

              <Button
                variant="outline"
                data-testid="next-page"
                disabled={localPage >= totalPages}
                onClick={() => handlePage(localPage + 1)}
              >
                Next
                <Icon
                  name="chevron-right"
                  size={13}
                  className="ml-1"
                  aria-hidden="true"
                />
              </Button>
            </div>
          </div>
        </>
      )}
    </section>
  );
};
