export interface BulkNotificationRequest {
  ids: number[];
}

export interface NotificationEvent {
  id: number;
  insertedOn: string;
  updatedOn: string;
  entityType: string;
  entityId: number;
  eventName: string;
  isRead: boolean;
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
