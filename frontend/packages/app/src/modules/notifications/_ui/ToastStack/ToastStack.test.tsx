import '@testing-library/jest-dom';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { runSaga } from 'redux-saga';
import { apiClient } from '@api/client';
import notificationsSlice, { addNotification } from '@modules/notifications/_slices/notificationsSlice';
import { watchNotificationsWS } from '@modules/notifications/_sagas/notificationsWS';
import { ToastStack } from './ToastStack';
import type { NotificationDTO } from '@modules/notifications/_types';
import type { RootState } from '@store/store';

jest.mock('@taskwell/ui', () => ({
  Icon: jest.fn(({ name, title }: any) => (
    <i data-testid="mock-icon" data-name={name} title={title} />
  )),
}));

jest.mock('@modules/themes/_hooks/useTheme', () => ({
  useTheme: jest.fn(() => ({
    theme: { id: 'light', name: 'Light', variant: 'light' as const },
    setTheme: jest.fn(),
    availableThemes: [],
  })),
}));

jest.mock('@api/client', () => ({
  apiClient: { get: jest.fn(), patch: jest.fn() },
}));

const patchMock = apiClient.patch as jest.Mock;

const dto = (overrides: Partial<NotificationDTO> = {}): NotificationDTO => ({
  id: 1,
  entityType: 'task',
  entityId: 42,
  isRead: false,
  insertedOn: '2026-12-01T08:00:00Z',
  updatedOn: '2026-12-01T08:00:00Z',
  title: 'Task name',
  message: 'Task description',
  url: '/api/tasks/42',
  ...overrides,
});

const makeStore = (items: NotificationDTO[]) =>
  configureStore({
    reducer: { '@notifications/notifications': notificationsSlice },
    preloadedState: {
      '@notifications/notifications': {
        items,
        pagination: { page: 1, size: 20, total: 0 },
        filters: { isRead: null, page: 1, size: 20 },
        loading: false,
        error: null,
        unreadCount: items.filter((item) => !item.isRead).length,
      },
    },
  });

const getState = (store: ReturnType<typeof makeStore>) =>
  store.getState()['@notifications/notifications'] as RootState[
    '@notifications/notifications'
  ];

const renderStack = (store: ReturnType<typeof makeStore>) =>
  render(
    <Provider store={store}>
      <ToastStack />
    </Provider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  patchMock.mockReset();
  patchMock.mockResolvedValue({});
});

afterEach(() => {
  cleanup();
});

describe('ToastStack', () => {
  it('renders one card per notification with title and entity id', () => {
    const store = makeStore([
      dto({ id: 1, title: 'Task one created' }),
      dto({ id: 2, title: 'Task two updated' }),
    ]);
    renderStack(store);

    expect(screen.getByTestId('notification-card-1')).toHaveTextContent(
      'Task one created',
    );
    expect(screen.getByTestId('notification-card-1')).toHaveTextContent(
      'task #42',
    );
    expect(screen.getByTestId('notification-card-2')).toHaveTextContent(
      'Task two updated',
    );
  });

  it('keeps the newest notification on top of the stack', () => {
    const store = makeStore([
      dto({ id: 2, title: 'Newer' }),
      dto({ id: 1, title: 'Older' }),
    ]);
    renderStack(store);

    const stack = screen.getByTestId('toast-stack');
    const cards = Array.from(stack.children).map((child) =>
      child.getAttribute('data-testid'),
    );
    expect(cards).toEqual([
      'notification-card-1',
      'notification-card-2',
    ]);
    expect(stack.lastElementChild).toHaveTextContent('Newer');
  });

  it('caps the rendered stack at 5 toasts, dropping the oldest', () => {
    const store = makeStore(
      Array.from({ length: 6 }, (_, index) =>
        dto({ id: index + 1, title: `Task ${index + 1}` }),
      ),
    );
    renderStack(store);

    expect(screen.getAllByTestId(/^notification-card-\d+$/)).toHaveLength(5);
    expect(screen.getByTestId('notification-card-1')).toBeInTheDocument();
    expect(screen.queryByTestId('notification-card-6')).toBeNull();
    const stack = screen.getByTestId('toast-stack');
    expect(stack.lastElementChild).toHaveTextContent('Task 1');
  });

  it('inserts a newly added notification on top of the stack', () => {
    const store = makeStore([
      dto({ id: 1, title: 'First' }),
      dto({ id: 2, title: 'Second' }),
    ]);
    renderStack(store);

    act(() => {
      store.dispatch(addNotification(dto({ id: 3, title: 'Third' })));
    });

    expect(screen.getAllByTestId(/^notification-card-\d+$/)).toHaveLength(3);
    expect(screen.getByTestId('notification-card-3')).toHaveTextContent(
      'Third',
    );
    const stack = screen.getByTestId('toast-stack');
    expect(stack.lastElementChild).toHaveTextContent('Third');
  });

  describe('auto-close', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('auto-closes a card after 2 seconds and marks it as read', () => {
      const store = makeStore([dto({ id: 1, isRead: false })]);
      renderStack(store);

      expect(screen.getByTestId('notification-card-1')).toBeInTheDocument();

      act(() => jest.advanceTimersByTime(2000));
      expect(screen.getByTestId('notification-card-1')).toHaveClass(
        'opacity-0',
      );

      act(() => jest.advanceTimersByTime(300));
      expect(screen.queryByTestId('notification-card-1')).toBeNull();

      const state = getState(store);
      const item = state.items.find((item) => item.id === 1);
      expect(item?.isRead).toBe(true);
      expect(state.unreadCount).toBe(0);
      expect(patchMock).toHaveBeenCalledTimes(1);
      expect(patchMock).toHaveBeenCalledWith('/api/notifications/1/read');
    });

    it('marks the card as read and removes it on X click', () => {
      const store = makeStore([dto({ id: 1, isRead: false })]);
      renderStack(store);

      const card = screen.getByTestId('notification-card-1');
      fireEvent.click(within(card).getByTestId('close-button'));

      expect(card).toHaveClass('opacity-0');
      expect(screen.queryByTestId('notification-card-1')).not.toBeNull();

      act(() => jest.advanceTimersByTime(300));
      expect(screen.queryByTestId('notification-card-1')).toBeNull();

      const state = getState(store);
      expect(state.items.find((item) => item.id === 1)?.isRead).toBe(true);
      expect(patchMock).toHaveBeenCalledTimes(1);
      expect(patchMock).toHaveBeenCalledWith('/api/notifications/1/read');
    });

    it('dismisses the card even when the read API call fails', () => {
      patchMock.mockRejectedValue(new Error('gateway down'));
      const store = makeStore([dto({ id: 1 })]);
      renderStack(store);

      act(() => jest.advanceTimersByTime(2000));
      act(() => jest.advanceTimersByTime(300));
      expect(screen.queryByTestId('notification-card-1')).toBeNull();

      expect(getState(store).items.find((item) => item.id === 1)?.isRead).toBe(
        true,
      );
    });

    it('suspends all auto-close timers while the stack is hovered', () => {
      const store = makeStore([
        dto({ id: 1, title: 'First' }),
        dto({ id: 2, title: 'Second' }),
      ]);
      renderStack(store);

      fireEvent.mouseEnter(screen.getByTestId('toast-stack'));
      act(() => jest.advanceTimersByTime(2000));
      expect(screen.getByTestId('notification-card-1')).toBeInTheDocument();
      expect(screen.getByTestId('notification-card-2')).toBeInTheDocument();

      fireEvent.mouseLeave(screen.getByTestId('toast-stack'));
      act(() => jest.advanceTimersByTime(2000));
      act(() => jest.advanceTimersByTime(300));
      expect(screen.queryByTestId('notification-card-1')).toBeNull();
      expect(screen.queryByTestId('notification-card-2')).toBeNull();
    });

    it('resumes each timer with its remaining time after mouse leave', () => {
      const store = makeStore([dto({ id: 1 })]);
      renderStack(store);

      act(() => jest.advanceTimersByTime(500));
      fireEvent.mouseEnter(screen.getByTestId('toast-stack'));
      act(() => jest.advanceTimersByTime(10000));
      fireEvent.mouseLeave(screen.getByTestId('toast-stack'));

      act(() => jest.advanceTimersByTime(1499));
      expect(screen.getByTestId('notification-card-1')).toBeInTheDocument();

      act(() => jest.advanceTimersByTime(1));
      expect(screen.getByTestId('notification-card-1')).toHaveClass(
        'opacity-0',
      );
      act(() => jest.advanceTimersByTime(300));
      expect(screen.queryByTestId('notification-card-1')).toBeNull();
    });

    it('dismissing one toast does not restart the other cards timers', () => {
      const store = makeStore([
        dto({ id: 1, title: 'First' }),
        dto({ id: 2, title: 'Second' }),
      ]);
      renderStack(store);

      act(() => jest.advanceTimersByTime(500));

      const card1 = screen.getByTestId('notification-card-1');
      fireEvent.click(within(card1).getByTestId('close-button'));
      expect(card1).toHaveClass('opacity-0');

      act(() => jest.advanceTimersByTime(1499));
      expect(screen.getByTestId('notification-card-2')).toBeInTheDocument();

      act(() => jest.advanceTimersByTime(1));
      expect(screen.getByTestId('notification-card-2')).toHaveClass(
        'opacity-0',
      );

      act(() => jest.advanceTimersByTime(300));
      expect(screen.queryByTestId('notification-card-2')).toBeNull();
      expect(screen.queryByTestId('notification-card-1')).toBeNull();
    });
  });

  describe('WebSocket integration', () => {
    class MockWebSocket {
      url: string;
      onmessage: ((ev: MessageEvent) => void) | null = null;

      constructor(url: string) {
        this.url = url;
      }

      close() {}

      receive(data: string) {
        this.onmessage?.(new MessageEvent('message', { data }) as unknown as MessageEvent);
      }
    }

    let socket: MockWebSocket | null = null;
    const originalWebSocket = (globalThis as any).WebSocket;

    beforeEach(() => {
      socket = null;
      (globalThis as any).WebSocket = function (url: string) {
        socket = new MockWebSocket(url);
        return socket;
      } as any;
    });

    afterEach(() => {
      socket?.close();
      (globalThis as any).WebSocket = originalWebSocket;
    });

    it('renders a toast when a new notification arrives via WebSocket', async () => {
      const store = makeStore([]);
      renderStack(store);

      runSaga(
        { dispatch: store.dispatch, getState: () => store.getState },
        watchNotificationsWS,
      );

      expect(socket).not.toBeNull();
      socket!.receive(
        JSON.stringify(dto({ id: 7, title: 'Task pushed via WS' })),
      );

      await waitFor(() =>
        expect(screen.getByTestId('notification-card-7')).toBeInTheDocument(),
      );
      expect(screen.getByTestId('notification-card-7')).toHaveTextContent(
        'Task pushed via WS',
      );

      socket!.close();
    });
  });
});
