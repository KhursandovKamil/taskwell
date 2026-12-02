import type { NotificationDTO } from './notification';

export interface NotificationCardProps {
  notification: NotificationDTO;
  isSuspended?: boolean;
  exiting?: boolean;
  onClose?: (id: number) => void;
}

export type EventType = 'created' | 'updated' | 'deleted' | 'info';
