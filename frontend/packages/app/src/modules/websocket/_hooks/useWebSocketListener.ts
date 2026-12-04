import { useDispatch } from 'react-redux';
import { notificationsSlice } from '@modules/notifications/_slices';
import type { NotificationEvent } from '@modules/websocket/_types';
import { useWebSocketEvent } from '@modules/websocket/_hooks';

export const useWebSocketListener = () => {
  const dispatch = useDispatch();

  useWebSocketEvent(undefined, (data) => {
    if (
      data !== null &&
      typeof data === 'object' &&
      'id' in data &&
      typeof (data as Record<string, unknown>).id === 'number'
    ) {
      dispatch(
        notificationsSlice.actions.addNotification(data as NotificationEvent),
      );
    }
  });

  return null;
};
