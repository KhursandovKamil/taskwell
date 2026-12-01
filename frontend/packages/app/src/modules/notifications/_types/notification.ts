export interface NotificationDTO {
  id: number;
  entityType: string;
  entityId: number;
  isRead: boolean;
  insertedOn: string;
  updatedOn: string;
  title: string;
  message?: string;
  url?: string;
}

export interface BulkNotificationRequest {
  ids: number[];
}

export interface NotificationsPage {
  content: NotificationDTO[];
  totalElements: number;
}

export interface NotificationFilters {
  isRead: boolean | null;
  page: number;
  size: number;
}
