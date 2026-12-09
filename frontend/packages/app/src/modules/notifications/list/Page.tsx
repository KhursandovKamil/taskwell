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
import { Pagination } from '@ui/Pagination';
import { ConfirmModal } from '@ui/ConfirmModal';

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
  const [deleteId, setDeleteId] = useState<number | null>(null);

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
      className={`space-y-4 ${selectedIds.size > 0 ? 'pb-28' : ''}`}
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
                        aria-label="Delete notification"
                        data-testid={`delete-${notification.id}`}
                        className="!text-[var(--ts-color-danger)] border-0 !border-[var(--ts-color-danger)] hover:!bg-[var(--ts-color-danger)]/10 hover:!text-[var(--ts-color-danger)]"
                        onClick={() => setDeleteId(notification.id)}
                      >
                        <Icon
                          name="trash"
                          size={13}
                        />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {selectedIds.size > 0 && (
                <div
                  data-testid="bulk-actions"
                  role="region"
                  aria-label="Bulk actions"
                  className="fixed bottom-[40px] left-1/2 z-50 flex w-[600px] max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded border border-[var(--ts-color-border)] bg-[color-mix(in_srgb,var(--ts-color-surface)_88%,var(--ts-color-text))] p-3 shadow-lg"
                >
                  <span className="mr-auto text-sm font-medium text-[var(--ts-color-text)]">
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
                    className="!text-[var(--ts-color-danger)] !border-[var(--ts-color-danger)] hover:!bg-[var(--ts-color-danger)]/10 hover:!text-[var(--ts-color-danger)]"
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

          <Pagination
            page={localPage}
            size={localSize}
            total={pagination.total}
            itemsLabel="notifications"
            className="border-t border-[var(--ts-color-border)]"
            onPageChange={handlePage}
            onSizeChange={(nextSize) => {
              setLocalSize(nextSize);
              setLocalPage(1);
            }}
          />
        </>
      )}
      <ConfirmModal
        show={deleteId != null}
        title="Delete notification"
        message="Are you sure you want to delete this notification?"
        confirmDisabled={deleteId == null}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId == null) return;
          const id = deleteId;
          setDeleteId(null);
          handleDeleteItem(id);
        }}
      />
    </section>
  );
};
