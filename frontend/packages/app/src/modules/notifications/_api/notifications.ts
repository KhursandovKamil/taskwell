import { apiClient } from '@api/client';
import type {
  BulkNotificationRequest,
  NotificationsPage,
} from '@modules/notifications/_types';
import type { NotificationEvent } from '@modules/websocket/_types';

export interface NotificationPageParams {
  isRead: boolean | null;
  page: number;
  size: number;
}

export function fetchNotifications(params: NotificationPageParams) {
  const searchParams = new URLSearchParams();

  searchParams.set('page', String(params.page - 1));
  searchParams.set('size', String(params.size));

  if (params.isRead !== null) {
    searchParams.set('readStatus', params.isRead ? 'READ' : 'UNREAD');
  }

  return apiClient.get<NotificationsPage>('/api/notifications', {
    params: searchParams,
  });
}

export function markNotificationRead(id: number) {
  return apiClient.patch<NotificationEvent>(`/api/notifications/${id}/read`);
}

export function markNotificationsRead(ids: number[]) {
  const body: BulkNotificationRequest = { ids };

  return apiClient.patch<void, BulkNotificationRequest>(
    '/api/notifications/bulk/read',
    body,
  );
}

export function markNotificationsUnread(ids: number[]) {
  const body: BulkNotificationRequest = { ids };

  return apiClient.patch<void, BulkNotificationRequest>(
    '/api/notifications/bulk/unread',
    body,
  );
}

export function deleteNotifications(ids: number[]) {
  const body: BulkNotificationRequest = { ids };

  return apiClient.patch<void, BulkNotificationRequest>(
    '/api/notifications/bulk/delete',
    body,
  );
}
