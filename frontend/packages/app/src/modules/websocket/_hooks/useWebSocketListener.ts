import { useDispatch } from 'react-redux';
import { notificationsSlice } from '@modules/notifications/_slices';
import type { NotificationEvent } from '@modules/notifications/_types';
import { useWebSocketEvent } from '@modules/websocket/_hooks';
import { websocketSlice } from '@modules/websocket/_slices';

export const useWebSocketListener = () => {
  const dispatch = useDispatch();

  useWebSocketEvent(undefined, (data) => {
    console.log('useWebSocketEvent', data);

    if (
      data !== null &&
      typeof data === 'object' &&
      'id' in data &&
      'entityType' in data &&
      'entityId' in data &&
      'eventName' in data
    ) {
      console.log('useWebSocketEvent: passed conditions', data);

      dispatch(
        notificationsSlice.actions.addNotification(data as NotificationEvent),
      );

      dispatch(notificationsSlice.actions.fetchUnreadCount());

      dispatch(websocketSlice.actions.addMessage(data as NotificationEvent));
    }
  });
};
