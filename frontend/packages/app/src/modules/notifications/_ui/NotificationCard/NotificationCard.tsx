import { useTheme } from '@modules/themes/_hooks/useTheme';
import { getNotificationMessage } from '@modules/notifications/_utils';
import type { NotificationCardProps, EventType } from '../../_types';

const inferEventType = (eventName: string): EventType => {
  switch (eventName) {
    case 'created':
      return 'created';

    case 'updated':
      return 'updated';

    case 'deleted':
      return 'deleted';

    default:
      return 'info';
  }
};

const accentClass = (eventType: EventType, variant: string): string => {
  const shade = variant === 'dark' ? '400' : '500';

  switch (eventType) {
    case 'created':
      return `border-l-4 border-l-green-${shade}`;

    case 'updated':
      return `border-l-4 border-l-orange-${shade}`;

    case 'deleted':
      return `border-l-4 border-l-red-${shade}`;

    case 'info':
      return `border-l-4 border-l-blue-${shade}`;
  }
};

export const NotificationCard = ({ notification }: NotificationCardProps) => {
  const { theme } = useTheme();

  const eventType = inferEventType(notification.eventName);

  return (
    <div
      data-testid={`notification-card-${notification.id}`}
      className={`
        relative
        flex
        items-center
        gap-3
        w-[400px]
        h-[80px]
        rounded-lg
        border
        border-[var(--ts-color-border)]
        ${accentClass(eventType, theme.variant)}
        bg-[var(--ts-color-surface)]
        text-[var(--ts-color-text)]
        p-3
        pr-4
      `}
    >
      <div
        className="flex-shrink-0 w-2 h-2 rounded-full"
        style={{
          backgroundColor:
            eventType === 'created'
              ? theme.variant === 'dark'
                ? '#4ade80'
                : '#10b981'
              : eventType === 'updated'
                ? theme.variant === 'dark'
                  ? '#fdba74'
                  : '#f59e0b'
                : eventType === 'deleted'
                  ? theme.variant === 'dark'
                    ? '#f87171'
                    : '#ef4444'
                  : theme.variant === 'dark'
                    ? '#60a5fa'
                    : '#3b82f6',
        }}
      />

      <div className="flex-1 min-w-0">
        <p
          data-testid="notification-title"
          className="text-sm font-semibold text-[var(--ts-color-text)] leading-snug truncate"
        >
          {getNotificationMessage(notification)}
        </p>
        <p className="text-xs text-[var(--ts-color-text-muted)] truncate">
          {notification.entityType} #{notification.entityId}
        </p>
      </div>
    </div>
  );
};
