import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type {
  NotificationFilters,
  NotificationEvent,
} from '@modules/notifications/_types';
import { DEFAULT_PAGE_SIZE } from '@consts/pagination';

export interface NotificationsPagination {
  page: number;
  size: number;
  total: number;
}

export interface NotificationsState {
  items: NotificationEvent[];
  pagination: NotificationsPagination;
  filters: NotificationFilters;
  loading: boolean;
  error: string | null;
  unreadCount: number;
}

export const initialNotificationsState: NotificationsState = {
  items: [],
  pagination: { page: 1, size: DEFAULT_PAGE_SIZE, total: 0 },
  filters: { isRead: null, page: 1, size: DEFAULT_PAGE_SIZE },
  loading: false,
  error: null,
  unreadCount: 0,
};

export const notificationsSlice = createSlice({
  name: '@notifications/notifications',
  initialState: initialNotificationsState,

  reducers: {
    fetchNotifications: (state, action: PayloadAction<NotificationFilters>) => {
      state.loading = true;
      state.error = null;
      state.filters = action.payload;
      state.pagination.page = action.payload.page;
      state.pagination.size = action.payload.size;
    },

    fetchUnreadCount: (_state) => {},

    fetchNotificationsSuccess: (
      state,
      action: PayloadAction<{ items: NotificationEvent[]; total: number }>,
    ) => {
      state.loading = false;
      state.error = null;
      state.items = action.payload.items;
      state.pagination.total = action.payload.total;
    },

    fetchNotificationsFailure: (state, action: PayloadAction<string>) => {
      state.loading = false;
      state.error = action.payload;
    },

    setFilters: (
      state,
      action: PayloadAction<Partial<NotificationFilters>>,
    ) => {
      state.filters = { ...state.filters, ...action.payload };
    },

    setUnreadCount: (state, action: PayloadAction<number>) => {
      state.unreadCount = action.payload;
    },

    markAsRead: (state, action: PayloadAction<number>) => {
      const item = state.items.find((item) => item.id === action.payload);

      if (item && !item.isRead) {
        item.isRead = true;

        state.unreadCount = Math.max(0, state.unreadCount - 1);
      }
    },

    markAsUnread: (state, action: PayloadAction<number>) => {
      const item = state.items.find((item) => item.id === action.payload);

      if (item && item.isRead) {
        item.isRead = false;
        state.unreadCount += 1;
      }
    },

    markBulkAsRead: (state, action: PayloadAction<number[]>) => {
      const ids = new Set(action.payload);
      let count = 0;

      for (const item of state.items) {
        if (ids.has(item.id) && !item.isRead) {
          item.isRead = true;
          count += 1;
        }
      }

      state.unreadCount = Math.max(0, state.unreadCount - count);
    },

    markBulkAsUnread: (state, action: PayloadAction<number[]>) => {
      const ids = new Set(action.payload);
      let count = 0;

      for (const item of state.items) {
        if (ids.has(item.id) && item.isRead) {
          item.isRead = false;
          count += 1;
        }
      }

      state.unreadCount += count;
    },

    deleteNotification: (state, action: PayloadAction<number>) => {
      const index = state.items.findIndex((item) => item.id === action.payload);

      if (index !== -1) {
        if (!state.items[index].isRead) {
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }

        state.items.splice(index, 1);
      }
    },

    deleteNotifications: (state, action: PayloadAction<number[]>) => {
      const ids = new Set(action.payload);
      const removed = state.items.filter((item) => ids.has(item.id));

      state.items = state.items.filter((item) => !ids.has(item.id));

      const unreadRemoved = removed.filter((item) => !item.isRead).length;

      state.unreadCount = Math.max(0, state.unreadCount - unreadRemoved);
    },

    addNotification: (state, action: PayloadAction<NotificationEvent>) => {
      if (state.items.some((item) => item.id === action.payload.id)) {
        return;
      }

      const notification = {
        ...action.payload,
        isRead: Boolean(action.payload.isRead),
      };

      if (!notification.isRead) {
        state.unreadCount += 1;
      }

      const { isRead: filter, page, size } = state.filters;

      if (filter !== null && filter !== notification.isRead) {
        return;
      }

      state.pagination.total += 1;

      if (page === 1) {
        state.items.unshift(notification);
        state.items.splice(size);
      }
    },
  },

  selectors: {
    items: (state) => state.items,
    pagination: (state) => state.pagination,
    filters: (state) => state.filters,
    loading: (state) => state.loading,
    error: (state) => state.error,
    unreadCount: (state) => state.unreadCount,
  },
});
