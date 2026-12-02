import { act, render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import notificationsReducer from '@modules/notifications/_slices/notificationsSlice';
import { notify } from '@modules/websocket/_utils';
import { NotificationsWebSocketListener } from './NotificationsWebSocketListener';

const createStore = () =>
  configureStore({
    reducer: {
      '@notifications/notifications': notificationsReducer,
    },
  });

describe('NotificationsWebSocketListener', () => {
  it('dispatches addNotification for notification-like messages', () => {
    const store = createStore();
    const notification = {
      id: 7,
      entityType: 'task',
      entityId: 42,
      isRead: false,
      insertedOn: '2026-12-01T08:00:00Z',
      updatedOn: '2026-12-01T08:00:00Z',
      title: 'Task name',
      message: 'Task description',
      url: '/api/tasks/42',
    };

    render(
      <Provider store={store}>
        <NotificationsWebSocketListener />
      </Provider>,
    );

    act(() => notify(undefined, notification));

    const state = store.getState()['@notifications/notifications'];
    expect(state.items).toContainEqual(notification);
    expect(state.unreadCount).toBe(1);
  });

  it('ignores messages that are not notification-like', () => {
    const store = createStore();

    render(
      <Provider store={store}>
        <NotificationsWebSocketListener />
      </Provider>,
    );

    act(() => notify(undefined, { type: 'WS_CLOSE' }));
    act(() => notify(undefined, 'not-an-object'));
    act(() => notify(undefined, null));

    const state = store.getState()['@notifications/notifications'];
    expect(state.items).toHaveLength(0);
    expect(state.unreadCount).toBe(0);
  });
});
