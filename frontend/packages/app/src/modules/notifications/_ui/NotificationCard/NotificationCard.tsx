import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '@taskwell/ui';
import { useTheme } from '@modules/themes/_hooks/useTheme';
import type { NotificationDTO } from '@modules/notifications/_types';
import { AUTO_CLOSE_MS } from '@modules/notifications/_consts';

export interface NotificationCardProps {
  notification: NotificationDTO;
  isSuspended?: boolean;
  exiting?: boolean;
  onClose?: (id: number) => void;
}

type EventType = 'created' | 'updated' | 'deleted' | 'info';

const inferEventType = (title: string): EventType => {
  const lower = title.toLowerCase();
  if (lower.includes('created')) return 'created';
  if (lower.includes('updated')) return 'updated';
  if (lower.includes('deleted')) return 'deleted';
  return 'info';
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

export const NotificationCard = ({
  notification,
  isSuspended = false,
  exiting = false,
  onClose,
}: NotificationCardProps) => {
  const { theme } = useTheme();
  const [remainingMs, setRemainingMs] = useState(AUTO_CLOSE_MS);
  const [entered, setEntered] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedAtRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const handleAutoClose = useCallback(() => {
    timerRef.current = null;
    onClose?.(notification.id);
  }, [onClose, notification.id]);

  const handleClickClose = useCallback(() => {
    clearTimer();
    onClose?.(notification.id);
  }, [clearTimer, onClose, notification.id]);

  useEffect(() => {
    setEntered(true);
  }, []);

  useEffect(() => {
    clearTimer();
    if (isSuspended) {
      if (startedAtRef.current != null) {
        const startedAt = startedAtRef.current;
        setRemainingMs((prev) =>
          Math.max(0, prev - (Date.now() - startedAt)),
        );
        startedAtRef.current = null;
      }
      return;
    }
    if (remainingMs <= 0) return;
    startedAtRef.current = Date.now();
    timerRef.current = setTimeout(handleAutoClose, remainingMs);
    return () => clearTimer();
  }, [isSuspended, remainingMs, clearTimer, handleAutoClose]);

  const eventType = inferEventType(notification.title);

  return (
    <div
      data-testid={`notification-card-${notification.id}`}
      className={`
        relative flex items-center gap-3
        w-[400px] h-[80px]
        rounded-lg border border-[var(--ts-color-border)]
        ${accentClass(eventType, theme.variant)}
        bg-[var(--ts-color-surface)]
        text-[var(--ts-color-text)]
        p-3 pr-4
        transition-all duration-300 ease-out
        ${entered ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'}
        ${exiting ? 'opacity-0' : ''}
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
          title={notification.title}
        >
          {notification.title}
        </p>
        <p className="text-xs text-[var(--ts-color-text-muted)] truncate">
          {notification.entityType} #{notification.entityId}
        </p>
      </div>
      <button
        type="button"
        aria-label="Dismiss notification"
        data-testid="close-button"
        onClick={handleClickClose}
        className="absolute top-2 right-2 p-1 leading-none text-[var(--ts-color-text-muted)] hover:text-[var(--ts-color-text)] rounded hover:bg-[var(--ts-color-surface)]/50 transition-colors"
      >
        <Icon name="x" size={16} title="Dismiss" />
      </button>
    </div>
  );
};

NotificationCard.displayName = 'NotificationCard';
