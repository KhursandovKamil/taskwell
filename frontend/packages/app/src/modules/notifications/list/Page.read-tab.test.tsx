import {
  act,
  render,
  screen,
  fireEvent,
  waitFor,
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import { apiClient } from '@api/client';
import { NotificationsListPage } from './Page';
import { notificationsSlice } from '@modules/notifications/_slices';
import { notificationsSaga } from '@modules/notifications/_sagas/notificationsSaga';

jest.mock('@api/client', () => ({
  apiClient: { get: jest.fn(), patch: jest.fn() },
}));

jest.mock('@modules/themes/_hooks/useTheme', () => ({
  useTheme: () => ({ theme: { variant: 'light' } }),
}));

jest.mock('@taskwell/ui', () => ({
  Button: ({ children, ...props }: any) => (
    <button {...props}>{children}</button>
  ),
  Header: ({ children }: any) => <h2>{children}</h2>,
  Icon: () => <i />,
  Modal: Object.assign(() => null, {
    Header: () => null,
    Title: () => null,
    Body: () => null,
    Footer: () => null,
  }),
}));

const getMock = apiClient.get as jest.Mock;

const makeStore = () => {
  const saga = createSagaMiddleware();
  const store = configureStore({
    reducer: { [notificationsSlice.name]: notificationsSlice.reducer } as any,
    middleware: (gdm) =>
      gdm({ thunk: false, serializableCheck: false }).concat(saga),
  });
  saga.run(notificationsSaga);
  return store;
};

const base = {
  entityType: 'task',
  eventName: 'updated',
  insertedOn: '2026-12-01T08:00:00',
  updatedOn: '2026-12-01T08:00:00',
};

const row = (id: number, isRead: boolean) => ({
  ...base,
  id,
  entityId: id,
  isRead,
});

const respond = (byStatus: Record<string, unknown[]>) =>
  getMock.mockImplementation((_url: string, config: any) => {
    const content = byStatus[config.params.get('readStatus') ?? 'ALL'];
    return Promise.resolve({
      data: { content, totalElements: content.length },
    });
  });

const renderPage = () =>
  render(
    <Provider store={makeStore()}>
      <NotificationsListPage />
    </Provider>,
  );

const expectReadRows = (ids: number[]) => {
  expect(screen.getAllByTestId('notification-title')).toHaveLength(ids.length);
  screen.getAllByTestId('notification-title').forEach((t) => {
    expect(t).toHaveClass('font-normal');
    expect(t).not.toHaveClass('font-semibold');
  });
  screen
    .getAllByTestId('notification-dot')
    .forEach((d) => expect(d).toHaveClass('invisible'));
  ids.forEach((id) =>
    expect(screen.getByTestId(`toggle-${id}`)).toHaveTextContent(
      'Mark as unread',
    ),
  );
  expect(screen.queryByText('Mark as read')).toBeNull();
};

beforeEach(() => getMock.mockReset());

describe('Read tab', () => {
  it('shows read rows after switching from All using per-status payloads', async () => {
    respond({
      ALL: [row(10, false), row(11, true)],
      READ: [row(1, true), row(2, true)],
      UNREAD: [row(10, false)],
    });
    renderPage();

    await waitFor(() => expect(screen.getByTestId('toggle-10')).toBeTruthy());
    expect(screen.getByTestId('toggle-10')).toHaveTextContent('Mark as read');

    fireEvent.click(screen.getByTestId('filter-read'));

    await waitFor(() => expect(screen.getByTestId('toggle-1')).toBeTruthy());
    expect(screen.queryByTestId('toggle-10')).toBeNull();
    expectReadRows([1, 2]);
  });

  it('keeps read rows when an earlier All response resolves last', async () => {
    let resolveAll!: (v: unknown) => void;
    const page = (content: unknown[]) => ({
      data: { content, totalElements: content.length },
    });
    getMock.mockImplementation((_url: string, config: any) =>
      config.params.get('readStatus') === 'READ'
        ? Promise.resolve(page([row(1, true), row(2, true)]))
        : new Promise((resolve) => {
            resolveAll = resolve;
          }),
    );
    renderPage();

    fireEvent.click(screen.getByTestId('filter-read'));
    await waitFor(() => expect(screen.getByTestId('toggle-1')).toBeTruthy());

    await act(async () => {
      resolveAll(page([row(10, false), row(11, false)]));
    });

    expect(screen.queryByTestId('toggle-10')).toBeNull();
    expectReadRows([1, 2]);
  });
});
