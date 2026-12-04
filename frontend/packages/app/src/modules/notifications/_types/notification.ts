import type { NotificationEvent } from '@modules/websocket/_types';

export interface BulkNotificationRequest {
  ids: number[];
}

export interface NotificationsPage {
  content: NotificationEvent[];
  totalElements: number;
}

export interface NotificationFilters {
  isRead: boolean | null;
  page: number;
  size: number;
}
