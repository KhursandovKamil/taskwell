import {
  render,
  screen,
  fireEvent,
  cleanup,
  act,
} from '@testing-library/react';
import { Router } from './Router';

jest.mock('@modules/tasks/board', () => ({
  DashboardBoard: jest.fn(() => <div data-testid="dashboard-board" />),
}));

jest.mock('@modules/tasks/table/TasksTable', () => ({
  TasksTable: jest.fn(() => <div data-testid="tasks-table" />),
}));

jest.mock('@modules/notifications/list', () => ({
  NotificationsListPage: jest.fn(() => (
    <div data-testid="notifications-page" />
  )),
}));

describe('Router', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders the dashboard at the root route', () => {
    render(<Router />);
    expect(screen.getByTestId('dashboard-board')).not.toBeNull();
  });

  it('renders the tasks table at /tasks', () => {
    render(<Router />);
    act(() => {
      window.history.pushState(null, '', '/tasks');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.getByTestId('tasks-table')).not.toBeNull();
    expect(screen.queryByTestId('dashboard-board')).toBeNull();
  });

  it('renders the notifications page at /notifications', () => {
    render(<Router />);
    act(() => {
      window.history.pushState(null, '', '/notifications');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.getByTestId('notifications-page')).not.toBeNull();
    expect(screen.queryByTestId('dashboard-board')).toBeNull();
  });
});
