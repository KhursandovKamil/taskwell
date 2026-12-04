export interface NotificationEvent {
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
