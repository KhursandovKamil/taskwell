import type { NotificationEvent } from './notification';

export interface NotificationCardProps {
  notification: NotificationEvent;
  isSuspended?: boolean;
}

export type EventType = 'created' | 'updated' | 'deleted' | 'info';
