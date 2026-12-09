import { act, render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { notificationsSlice } from '@modules/notifications/_slices';
import { websocketSlice } from '@modules/websocket/_slices';
import { notify } from '../_utils/subscriptions';
import { useWebSocketListener } from './useWebSocketListener';

const Probe = () => {
  useWebSocketListener();
  return null;
};

const setup = () => {
  const actions: any[] = [];
  const store = configureStore({
    reducer: (state = {}, action: any) => {
      actions.push(action);
      return state;
    },
    middleware: (getDefault) =>
      getDefault({ serializableCheck: false, immutableCheck: false }),
  });
  render(
    <Provider store={store}>
      <Probe />
    </Provider>,
  );
  actions.length = 0;
  return actions;
};

const message = (eventName: string) => ({
  id: 7,
  insertedOn: '2024-01-01T00:00:00Z',
  updatedOn: '2024-01-01T00:00:00Z',
  entityType: 'TASK',
  entityId: 3,
  eventName,
  isRead: false,
});

describe('useWebSocketListener', () => {
  it.each(['created', 'updated', 'deleted'])(
    'handles a task %s message',
    (eventName) => {
      const actions = setup();
      const data = message(eventName);

      act(() => notify(undefined, data));

      expect(actions).toContainEqual(
        notificationsSlice.actions.addNotification(data),
      );
      expect(actions).toContainEqual(
        notificationsSlice.actions.fetchUnreadCount(),
      );
      expect(actions).toContainEqual(websocketSlice.actions.addMessage(data));
    },
  );

  it('ignores messages that are not notification events', () => {
    const actions = setup();

    act(() => notify(undefined, { foo: 'bar' }));
    act(() => notify(undefined, null));

    expect(actions).toEqual([]);
  });
});
