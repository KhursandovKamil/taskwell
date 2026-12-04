import '@testing-library/jest-dom';
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { BellButton } from './BellButton';
import { notificationsSlice } from '@modules/notifications/_slices';
import type { NotificationEvent } from '@modules/notifications/_types';
import { useNavigate } from 'react-router-dom';

jest.mock('@taskwell/ui', () => ({
  Icon: jest.fn(({ name, title }: any) => (
    <i
      data-testid="mock-icon"
      data-name={name}
      title={title}
    />
  )),
}));

jest.mock('react-router-dom', () => ({
  useNavigate: jest.fn(),
}));

const navigate = jest.fn();
(useNavigate as jest.Mock).mockImplementation(() => navigate);

const makeStore = (unreadCount = 0) =>
  configureStore({
    reducer: {
      '@notifications/notifications': notificationsSlice.reducer,
    },
    preloadedState: {
      '@notifications/notifications': {
        items: [],
        pagination: { page: 1, size: 20, total: 0 },
        filters: { isRead: null, page: 1, size: 20 },
        loading: false,
        error: null,
        unreadCount,
      },
    },
  });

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

describe('BellButton', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders the bell button in the header', () => {
    render(
      <Provider store={makeStore()}>
        <BellButton />
      </Provider>,
    );
    const bell = screen.getByTestId('bell-button');
    expect(bell).not.toBeNull();
    expect(bell).toHaveAttribute('aria-label', 'Notifications');
    expect(screen.getByTestId('mock-icon')).toHaveAttribute(
      'data-name',
      'bell',
    );
  });

  it('hides the unread counter when count is 0', () => {
    render(
      <Provider store={makeStore(0)}>
        <BellButton />
      </Provider>,
    );
    expect(screen.queryByTestId('unread-counter')).toBeNull();
  });

  it('shows the unread counter when count is at least 1', () => {
    render(
      <Provider store={makeStore(3)}>
        <BellButton />
      </Provider>,
    );
    expect(screen.getByTestId('unread-counter')).toHaveTextContent('3');
  });

  it('shows the exact count at 10', () => {
    render(
      <Provider store={makeStore(10)}>
        <BellButton />
      </Provider>,
    );
    expect(screen.getByTestId('unread-counter')).toHaveTextContent('10');
  });

  it('caps the counter at "10+" above 10', () => {
    render(
      <Provider store={makeStore(11)}>
        <BellButton />
      </Provider>,
    );
    expect(screen.getByTestId('unread-counter')).toHaveTextContent('10+');
  });

  it('navigates to /notifications when the bell is clicked', () => {
    render(
      <Provider store={makeStore(2)}>
        <BellButton />
      </Provider>,
    );
    fireEvent.click(screen.getByTestId('bell-button'));
    expect(navigate).toHaveBeenCalledWith('/notifications');
  });

  it('increments the counter reactively when a new unread notification arrives', async () => {
    const store = makeStore(0);
    render(
      <Provider store={store}>
        <BellButton />
      </Provider>,
    );
    expect(screen.queryByTestId('unread-counter')).toBeNull();

    store.dispatch(
      notificationsSlice.actions.addNotification(dto({ id: 1, isRead: false })),
    );
    await waitFor(() =>
      expect(screen.getByTestId('unread-counter')).toHaveTextContent('1'),
    );
  });

  it('does not increment the counter when the new notification is already read', async () => {
    const store = makeStore(0);
    render(
      <Provider store={store}>
        <BellButton />
      </Provider>,
    );
    expect(screen.queryByTestId('unread-counter')).toBeNull();

    store.dispatch(
      notificationsSlice.actions.addNotification(dto({ id: 1, isRead: true })),
    );
    await waitFor(() =>
      expect(screen.queryByTestId('unread-counter')).toBeNull(),
    );
  });
});
