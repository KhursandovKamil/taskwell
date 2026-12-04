import { useCallback, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { notificationsSlice } from '@modules/notifications/_slices';
import { WebsocketMessageCard } from '@modules/websocket/_ui';
import { MAX_TOASTS, TOAST_EXIT_MS } from '@modules/websocket/_consts';
import { websocketSlice } from '@modules/websocket/_slices';

export const ToastStack = () => {
  const dispatch = useDispatch();
  const items = useSelector(websocketSlice.selectors.messages);
  const [dismissedIds, setDismissedIds] = useState<Set<number>>(new Set());
  const [exitingIds, setExitingIds] = useState<Set<number>>(new Set());
  const [isHovered, setIsHovered] = useState(false);

  console.log('ToastStack items', items);

  const visible = items
    .filter((item) => !dismissedIds.has(item.id))
    .slice(0, MAX_TOASTS);

  const onCloseRef = useRef<(id: number) => void>(() => undefined);

  onCloseRef.current = (id: number) => {
    if (dismissedIds.has(id) || exitingIds.has(id)) {
      return;
    }

    setExitingIds((prev) => new Set([...prev, id]));

    setTimeout(() => {
      setDismissedIds((prev) => {
        const next = new Set(prev);

        next.add(id);

        return next;
      });
    }, TOAST_EXIT_MS);
  };

  const handleClose = useCallback((id: number, isManualClose: boolean) => {
    onCloseRef.current(id);

    if (isManualClose) {
      dispatch(notificationsSlice.actions.markAsRead(id));
    }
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
      {visible.reverse().map((message) => (
        <WebsocketMessageCard
          key={message.id}
          message={message}
          isSuspended={isHovered}
          exiting={exitingIds.has(message.id)}
          onClose={handleClose}
        />
      ))}
    </div>
  );
};
