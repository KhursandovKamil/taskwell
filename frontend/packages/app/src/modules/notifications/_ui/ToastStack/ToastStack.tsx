import { useCallback, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { notificationsSlice } from '@modules/notifications/_slices';
import { markNotificationRead } from '@modules/notifications/_api';
import type { RootState } from '@store/store';
import type { NotificationDTO } from '@modules/notifications/_types';
import { NotificationCard } from '../NotificationCard';
import { MAX_TOASTS, TOAST_EXIT_MS } from '@modules/notifications/_consts';

export const ToastStack = () => {
  const dispatch = useDispatch();
  const items = useSelector(
    (state: RootState) => state['@notifications/notifications'].items,
  );
  const [dismissedIds, setDismissedIds] = useState<Set<number>>(new Set());
  const [exitingIds, setExitingIds] = useState<Set<number>>(new Set());
  const [isHovered, setIsHovered] = useState(false);

  const visible = items
    .filter((item) => !dismissedIds.has(item.id))
    .slice(0, MAX_TOASTS);

  const onCloseRef = useRef<(id: number) => void>(() => undefined);
  onCloseRef.current = (id: number) => {
    if (dismissedIds.has(id) || exitingIds.has(id)) {
      return;
    }

    dispatch(notificationsSlice.actions.markAsRead(id));
    void markNotificationRead(id).catch(() => {});
    setExitingIds((prev) => new Set([...prev, id]));

    setTimeout(() => {
      setDismissedIds((prev) => {
        const next = new Set(prev);
        next.add(id);
        return next;
      });
    }, TOAST_EXIT_MS);
  };

  const handleClose = useCallback((id: number) => {
    onCloseRef.current(id);
  }, []);

  const handleMouseEnter = useCallback(() => setIsHovered(true), []);
  const handleMouseLeave = useCallback(() => setIsHovered(false), []);

  return (
    <div
      data-testid="toast-stack"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="fixed bottom-6 right-6 z-[60] flex flex-col-reverse gap-2 pointer-events-auto"
    >
      {visible.reverse().map((notification) => (
        <NotificationCard
          key={notification.id}
          notification={notification}
          isSuspended={isHovered}
          exiting={exitingIds.has(notification.id)}
          onClose={handleClose}
        />
      ))}
    </div>
  );
};

ToastStack.displayName = 'ToastStack';
