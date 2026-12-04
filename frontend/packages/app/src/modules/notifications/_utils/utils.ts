import { NotificationEvent } from '../_types';

export function getNotificationMessage(event: NotificationEvent) {
  const entity =
    event.entityType.charAt(0).toUpperCase() + event.entityType.slice(1);

  switch (event.eventName) {
    case 'created':
      return `${entity} #${event.entityId} created successfully.`;

    case 'updated':
      return `${entity} #${event.entityId} updated successfully.`;

    case 'deleted':
      return `${entity} #${event.entityId} deleted successfully.`;

    default:
      return `${entity} #${event.entityId}; event ${event.eventName}.`;
  }
}
