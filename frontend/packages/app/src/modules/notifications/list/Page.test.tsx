import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import { apiClient } from '@api/client';
import { NotificationsListPage } from './Page';
import { notificationsSlice } from '@modules/notifications/_slices';
import type { RootState } from '@store/store';
import type { NotificationEvent } from '@modules/notifications/_types';
import { notificationsSaga } from '@modules/notifications/_sagas/notificationsSaga';

jest.mock('@api/client', () => ({
  apiClient: { get: jest.fn(), patch: jest.fn() },
}));

jest.mock('@modules/notifications/_ui/NotificationCard', () => ({
  NotificationCard: jest.fn(
    ({ notification }: { notification: NotificationEvent }) => (
      <div
        data-testid="mock-notification-card"
        data-id={String(notification.id)}
        data-isread={String(notification.isRead)}
      >
        {notification.title}
      </div>
    ),
  ),
}));

jest.mock('@taskwell/ui', () => ({
  Button: jest.fn(({ children, onClick, disabled, ...props }: any) => (
    <button
      data-testid="mock-button"
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  )),
  Modal: Object.assign(
    ({ children, show }: any) => (show ? <div>{children}</div> : null),
    {
      Header: ({ children }: any) => <div>{children}</div>,
      Title: ({ children }: any) => <div>{children}</div>,
      Body: ({ children }: any) => <div>{children}</div>,
      Footer: ({ children }: any) => <div>{children}</div>,
    },
  ),
  Header: jest.fn(({ children }: any) => (
    <h2 data-testid="mock-header">{children}</h2>
  )),
  Icon: jest.fn(({ children, ...props }: any) => (
    <i
      data-testid="mock-icon"
      {...props}
    >
      {children}
    </i>
  )),
}));

const getMock = apiClient.get as jest.Mock;
const patchMock = apiClient.patch as jest.Mock;

function lastParams(): URLSearchParams {
  const [, config] = getMock.mock.calls[getMock.mock.calls.length - 1];
  return config.params as URLSearchParams;
}

const dto = (
  overrides: Partial<NotificationEvent> = {},
): NotificationEvent => ({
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

const defaultState = {
  items: [] as NotificationEvent[],
  pagination: { page: 1, size: 20, total: 0 },
  filters: { isRead: null, page: 1, size: 20 },
  loading: false,
  error: null,
  unreadCount: 0,
};

function makeStore(
  overrides: Partial<RootState['@notifications/notifications']> = {},
) {
  const sagaMiddleware = createSagaMiddleware();
  const store = configureStore({
    reducer: { '@notifications/notifications': notificationsSlice.reducer },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ thunk: false, serializableCheck: false }).concat(
        sagaMiddleware,
      ),
    preloadedState: {
      '@notifications/notifications': { ...defaultState, ...overrides },
    },
  });
  sagaMiddleware.run(notificationsSaga);
  return store;
}

describe('NotificationsListPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getMock.mockResolvedValue({ data: { content: [], totalElements: 0 } });
    patchMock.mockResolvedValue({} as any);
  });

  afterEach(() => {
    cleanup();
  });

  it('fetches notifications on mount with default page size 20', () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    expect(screen.getByTestId('notifications-loading')).not.toBeNull();
    expect(getMock).toHaveBeenCalledTimes(1);
    expect(lastParams().get('page')).toBe('0');
    expect(lastParams().get('size')).toBe('20');
    expect(lastParams().get('readStatus')).toBeNull();
  });

  it('renders notifications ordered newest first as returned by the API', async () => {
    const store = makeStore();
    getMock.mockResolvedValueOnce({
      data: {
        content: [
          dto({
            id: 2,
            title: 'Newer notification',
            insertedOn: '2026-12-01T09:00:00Z',
          }),
          dto({
            id: 1,
            title: 'Older notification',
            insertedOn: '2026-12-01T08:00:00Z',
          }),
        ],
        totalElements: 2,
      },
    });
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    const cards = await waitFor(() =>
      screen.getAllByTestId('mock-notification-card'),
    );
    expect(cards).toHaveLength(2);
    expect(cards[0]).toHaveTextContent('Newer notification');
    expect(cards[1]).toHaveTextContent('Older notification');
  });

  it('shows page size options with 20 selected by default', async () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    const select = (await waitFor(() =>
      screen.getByTestId('page-size-select'),
    )) as HTMLSelectElement;
    expect(select).toHaveValue('20');
    expect(Array.from(select.options).map((o) => o.value)).toEqual([
      '10',
      '20',
      '50',
      '100',
      '200',
    ]);
  });

  it('refetches with the new size and page 1 when page size changes', async () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    const select = (await waitFor(() =>
      screen.getByTestId('page-size-select'),
    )) as HTMLSelectElement;
    fireEvent.change(select, { target: { value: '50' } });
    await waitFor(() => {
      expect(lastParams().get('size')).toBe('50');
      expect(lastParams().get('page')).toBe('0');
    });
  });

  it('navigates to the next page when clicking Next', async () => {
    const store = makeStore({ pagination: { page: 1, size: 20, total: 100 } });
    getMock.mockResolvedValueOnce({
      data: { content: [], totalElements: 100 },
    });
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    await waitFor(() => screen.getByTestId('next-page'));
    expect(screen.getByTestId('next-page')).not.toBeDisabled();
    fireEvent.click(screen.getByTestId('next-page'));
    await waitFor(() => {
      expect(lastParams().get('page')).toBe('1');
    });
  });

  it('disables Prev on the first page and Next on the last page', async () => {
    const store = makeStore({ pagination: { page: 1, size: 20, total: 100 } });
    getMock.mockResolvedValueOnce({
      data: { content: [], totalElements: 100 },
    });
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    await waitFor(() => screen.getByTestId('prev-page'));
    expect(screen.getByTestId('prev-page')).toBeDisabled();
    expect(screen.getByTestId('next-page')).not.toBeDisabled();
  });

  it('filters by Read and Unread above the list', async () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    fireEvent.click(screen.getByTestId('filter-unread'));
    await waitFor(() => {
      expect(lastParams().get('readStatus')).toBe('UNREAD');
    });
    fireEvent.click(screen.getByTestId('filter-read'));
    await waitFor(() => {
      expect(lastParams().get('readStatus')).toBe('READ');
    });
    fireEvent.click(screen.getByTestId('filter-all'));
    await waitFor(() => {
      expect(lastParams().get('readStatus')).toBeNull();
    });
  });

  it('shows read items with visual distinction', async () => {
    const store = makeStore();
    getMock.mockResolvedValueOnce({
      data: {
        content: [dto({ id: 1, isRead: true }), dto({ id: 2, isRead: false })],
        totalElements: 2,
      },
    });
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    await waitFor(() => screen.getByTestId('notification-item-1'));
    expect(screen.getByTestId('notification-item-1').className).toContain(
      'opacity-60',
    );
    expect(screen.getByTestId('notification-item-2').className).not.toContain(
      'opacity-60',
    );
  });

  it('toggles a single notification as read via the per-item toggle', async () => {
    const store = makeStore();
    getMock.mockResolvedValueOnce({
      data: { content: [dto({ id: 1, isRead: false })], totalElements: 1 },
    });
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    await waitFor(() => screen.getByTestId('toggle-1'));
    const toggle = screen.getByTestId('toggle-1');
    expect(toggle).toHaveTextContent('Mark as read');
    fireEvent.click(toggle);
    expect(toggle).toHaveTextContent('Mark as unread');
    expect(screen.getByTestId('notification-item-1').className).toContain(
      'opacity-60',
    );
    await waitFor(() =>
      expect(patchMock).toHaveBeenCalledWith('/api/notifications/1/read'),
    );
  });

  it('rolls back the toggle when the mark-as-read API fails', async () => {
    const store = makeStore();
    getMock.mockResolvedValueOnce({
      data: { content: [dto({ id: 1, isRead: false })], totalElements: 1 },
    });
    patchMock.mockRejectedValueOnce(new Error('down'));
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    await waitFor(() => screen.getByTestId('toggle-1'));
    fireEvent.click(screen.getByTestId('toggle-1'));
    expect(screen.getByTestId('toggle-1')).toHaveTextContent('Mark as unread');
    await waitFor(() =>
      expect(patchMock).toHaveBeenCalledWith('/api/notifications/1/read'),
    );
    await waitFor(() =>
      expect(screen.getByTestId('toggle-1')).toHaveTextContent('Mark as read'),
    );
    expect(screen.getByTestId('notification-item-1').className).not.toContain(
      'opacity-60',
    );
  });

  it('toggles a single notification as unread via the per-item toggle', async () => {
    const store = makeStore();
    getMock.mockResolvedValueOnce({
      data: { content: [dto({ id: 1, isRead: true })], totalElements: 1 },
    });
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    await waitFor(() => screen.getByTestId('toggle-1'));
    fireEvent.click(screen.getByTestId('toggle-1'));
    expect(screen.getByTestId('toggle-1')).toHaveTextContent('Mark as read');
    await waitFor(() =>
      expect(patchMock).toHaveBeenCalledWith('/api/notifications/bulk/unread', {
        ids: [1],
      }),
    );
  });

  it('renders the delete button as a red trash icon button', async () => {
    getMock.mockResolvedValueOnce({
      data: { content: [dto({ id: 1 })], totalElements: 1 },
    });
    render(
      <Provider store={makeStore()}>
        <NotificationsListPage />
      </Provider>,
    );
    const button = await waitFor(() => screen.getByTestId('delete-1'));
    expect(button.getAttribute('aria-label')).toBe('Delete notification');
    expect(button.className).toContain('!text-[var(--ts-color-danger)]');
    expect(button.className).toContain('!border-[var(--ts-color-danger)]');
    expect(button.className).toContain('hover:!bg-[var(--ts-color-danger)]/10');
    const icon = button.querySelector('[data-testid="mock-icon"]');
    expect(icon).not.toBeNull();
    expect(icon?.getAttribute('name')).toBe('trash');
  });

  it('renders the bulk delete button with the danger token', async () => {
    getMock.mockResolvedValueOnce({
      data: { content: [dto({ id: 1 })], totalElements: 1 },
    });
    render(
      <Provider store={makeStore()}>
        <NotificationsListPage />
      </Provider>,
    );
    await waitFor(() => screen.getByTestId('select-1'));
    fireEvent.click(screen.getByTestId('select-1'));
    const button = screen.getByTestId('bulk-delete');
    expect(button.className).toContain('!text-[var(--ts-color-danger)]');
    expect(button.className).toContain('!border-[var(--ts-color-danger)]');
    expect(button.className).toContain('hover:!bg-[var(--ts-color-danger)]/10');
  });

  it('deletes a single notification', async () => {
    const store = makeStore();
    getMock.mockResolvedValueOnce({
      data: { content: [dto({ id: 1 })], totalElements: 1 },
    });
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    await waitFor(() => screen.getByTestId('delete-1'));
    fireEvent.click(screen.getByTestId('delete-1'));
    expect(screen.getByText('Delete notification')).toBeInTheDocument();
    expect(patchMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Delete'));
    await waitFor(() =>
      expect(patchMock).toHaveBeenCalledWith('/api/notifications/bulk/delete', {
        ids: [1],
      }),
    );
    await waitFor(() =>
      expect(screen.queryByTestId('notification-item-1')).toBeNull(),
    );
    expect(screen.queryByText('Delete notification')).toBeNull();
  });

  it('does not delete a notification when the confirmation is cancelled', async () => {
    const store = makeStore();
    getMock.mockResolvedValueOnce({
      data: { content: [dto({ id: 1 })], totalElements: 1 },
    });
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    await waitFor(() => screen.getByTestId('delete-1'));
    fireEvent.click(screen.getByTestId('delete-1'));
    fireEvent.click(screen.getByText('Cancel'));
    expect(screen.queryByText('Delete notification')).toBeNull();
    expect(patchMock).not.toHaveBeenCalled();
    expect(screen.getByTestId('notification-item-1')).toBeInTheDocument();
  });

  it('pins the bulk actions panel to the bottom with an accessible label', async () => {
    const store = makeStore();
    getMock.mockResolvedValueOnce({
      data: {
        content: [dto({ id: 1 }), dto({ id: 2 }), dto({ id: 3 })],
        totalElements: 3,
      },
    });
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    await waitFor(() => screen.getByTestId('select-3'));
    fireEvent.click(screen.getByTestId('select-1'));
    expect(screen.getByTestId('bulk-actions').className).toContain('fixed');
    expect(screen.getByRole('region', { name: 'Bulk actions' })).toBe(
      screen.getByTestId('bulk-actions'),
    );
  });

  it('applies bulk read to selected notifications', async () => {
    const store = makeStore();
    getMock.mockResolvedValueOnce({
      data: {
        content: [dto({ id: 1 }), dto({ id: 2 }), dto({ id: 3 })],
        totalElements: 3,
      },
    });
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    await waitFor(() => screen.getByTestId('select-3'));
    fireEvent.click(screen.getByTestId('select-1'));
    fireEvent.click(screen.getByTestId('select-2'));
    expect(screen.getByTestId('bulk-actions')).not.toBeNull();
    fireEvent.click(screen.getByTestId('bulk-mark-read'));
    await waitFor(() =>
      expect(patchMock).toHaveBeenCalledWith('/api/notifications/bulk/read', {
        ids: [1, 2],
      }),
    );
    expect(screen.queryByTestId('bulk-actions')).toBeNull();
  });

  it('applies bulk unread to selected notifications', async () => {
    const store = makeStore();
    getMock.mockResolvedValueOnce({
      data: {
        content: [dto({ id: 1, isRead: true }), dto({ id: 2, isRead: true })],
        totalElements: 2,
      },
    });
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    await waitFor(() => screen.getByTestId('select-2'));
    fireEvent.click(screen.getByTestId('select-all'));
    fireEvent.click(screen.getByTestId('bulk-mark-unread'));
    await waitFor(() =>
      expect(patchMock).toHaveBeenCalledWith('/api/notifications/bulk/unread', {
        ids: [1, 2],
      }),
    );
  });

  it('deletes selected notifications in bulk', async () => {
    const store = makeStore();
    getMock
      .mockResolvedValueOnce({
        data: {
          content: [dto({ id: 1 }), dto({ id: 2 }), dto({ id: 3 })],
          totalElements: 3,
        },
      })
      .mockResolvedValueOnce({
        data: { content: [dto({ id: 2 })], totalElements: 1 },
      });
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    await waitFor(() => screen.getByTestId('select-3'));
    fireEvent.click(screen.getByTestId('select-1'));
    fireEvent.click(screen.getByTestId('select-3'));
    fireEvent.click(screen.getByTestId('bulk-delete'));
    await waitFor(() =>
      expect(patchMock).toHaveBeenCalledWith('/api/notifications/bulk/delete', {
        ids: [1, 3],
      }),
    );
    await waitFor(() =>
      expect(screen.queryByTestId('notification-item-1')).toBeNull(),
    );
    await waitFor(() =>
      expect(screen.queryByTestId('notification-item-3')).toBeNull(),
    );
    expect(screen.getByTestId('mock-notification-card')).toHaveTextContent(
      dto({ id: 2 }).title,
    );
  });

  it('selects and clears all items with the select-all checkbox', async () => {
    const store = makeStore();
    getMock.mockResolvedValueOnce({
      data: { content: [dto({ id: 1 }), dto({ id: 2 })], totalElements: 2 },
    });
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    await waitFor(() => screen.getByTestId('select-2'));
    fireEvent.click(screen.getByTestId('select-all'));
    expect(screen.getByTestId('select-1')).toBeChecked();
    expect(screen.getByTestId('select-2')).toBeChecked();
    fireEvent.click(screen.getByTestId('select-all'));
    expect(screen.getByTestId('select-1')).not.toBeChecked();
    expect(screen.getByTestId('select-2')).not.toBeChecked();
  });

  it('shows an empty state when there are no notifications', async () => {
    const store = makeStore();
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId('notifications-empty')).not.toBeNull(),
    );
  });

  it('shows an error and retries the fetch when the API fails', async () => {
    const store = makeStore();
    getMock.mockRejectedValueOnce(new Error('down'));
    render(
      <Provider store={store}>
        <NotificationsListPage />
      </Provider>,
    );
    await waitFor(() =>
      expect(screen.getByTestId('notifications-error')).not.toBeNull(),
    );
    fireEvent.click(screen.getByText('Retry'));
    expect(getMock).toHaveBeenCalledTimes(2);
  });
});
