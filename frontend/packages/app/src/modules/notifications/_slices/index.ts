import notificationsReducer, {
  addNotification,
  deleteNotification,
  deleteNotifications,
  fetchNotifications,
  fetchNotificationsFailure,
  fetchNotificationsSuccess,
  markAsRead,
  markAsUnread,
  markBulkAsRead,
  markBulkAsUnread,
  setFilters,
  wsError,
} from './notificationsSlice';
export type { NotificationsState } from './notificationsSlice';
export type { NotificationFilters } from '../_types';
export {
  addNotification,
  deleteNotification,
  deleteNotifications,
  fetchNotifications,
  fetchNotificationsFailure,
  fetchNotificationsSuccess,
  markAsRead,
  markAsUnread,
  markBulkAsRead,
  markBulkAsUnread,
  setFilters,
  wsError,
};

export const notificationsSlices = {
  '@notifications/notifications': notificationsReducer,
};
