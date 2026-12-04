import type { NotificationEvent } from '@modules/websocket/_types';

export interface NotificationCardProps {
  notification: NotificationEvent;
  isSuspended?: boolean;
  exiting?: boolean;
  onClose?: (id: number) => void;
}

export type EventType = 'created' | 'updated' | 'deleted' | 'info';
