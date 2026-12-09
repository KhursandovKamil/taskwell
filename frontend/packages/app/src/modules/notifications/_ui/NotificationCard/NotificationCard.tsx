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

export const NotificationCard = ({ notification }: NotificationCardProps) => {
  const { theme } = useTheme();

  const eventType = inferEventType(notification.eventName);
  const isRead = Boolean(notification.isRead);

  return (
    <div
      data-testid={`notification-card-${notification.id}`}
      className={`
        relative
        flex
        items-center
        gap-3
        h-[80px]
        text-[var(--ts-color-text)]
        p-3
        pr-4
      `}
    >
      <div
        data-testid="notification-dot"
        className={`flex-shrink-0 w-2 h-2 rounded-full ${isRead ? 'invisible' : ''}`}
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
          className={`text-sm ${isRead ? 'font-normal' : 'font-semibold'} text-[var(--ts-color-text)] leading-snug truncate`}
        >
          {getNotificationMessage(notification)}
        </p>
      </div>
    </div>
  );
};
