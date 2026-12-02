import { useDispatch } from 'react-redux';
import { notificationsSlice } from '@modules/notifications/_slices';
import type { NotificationDTO } from '@modules/notifications/_types';
import { useWebSocketEvent } from '@modules/websocket/_hooks';

export const NotificationsWebSocketListener = () => {
  const dispatch = useDispatch();

  useWebSocketEvent(undefined, (data) => {
    if (
      data !== null &&
      typeof data === 'object' &&
      'id' in data &&
      typeof (data as Record<string, unknown>).id === 'number'
    ) {
      dispatch(
        notificationsSlice.actions.addNotification(data as NotificationDTO),
      );
    }
  });

  return null;
};

NotificationsWebSocketListener.displayName = 'NotificationsWebSocketListener';
