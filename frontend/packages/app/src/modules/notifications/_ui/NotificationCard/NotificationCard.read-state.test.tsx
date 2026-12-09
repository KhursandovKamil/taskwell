import '@testing-library/jest-dom';
import { cleanup, render, screen } from '@testing-library/react';
import { NotificationCard } from './NotificationCard';
import { useTheme } from '@modules/themes/_hooks/useTheme';
import type { NotificationEvent } from '../../_types';

jest.mock('@modules/themes/_hooks/useTheme', () => ({
  useTheme: jest.fn(),
}));

const useThemeMock = useTheme as jest.Mock;

const build = (
  overrides: Partial<Omit<NotificationEvent, 'isRead'>> & {
    isRead?: boolean | null;
  } = {},
): NotificationEvent => ({
  id: 1,
  insertedOn: '2026-12-01T08:00:00Z',
  updatedOn: '2026-12-01T08:00:00Z',
  entityType: 'task',
  entityId: 42,
  eventName: 'created',
  ...overrides,
  isRead: overrides.isRead as boolean,
});

beforeEach(() => {
  useThemeMock.mockReturnValue({
    theme: { id: 'light', name: 'Light', variant: 'light' },
  });
});

afterEach(cleanup);

describe('NotificationCard read state', () => {
  it('renders unread notification with dot and bold title', () => {
    render(<NotificationCard notification={build({ isRead: false })} />);

    expect(screen.getByTestId('notification-dot')).not.toHaveClass('invisible');
    expect(screen.getByTestId('notification-title')).toHaveClass(
      'font-semibold',
    );
    expect(screen.getByTestId('notification-title')).not.toHaveClass(
      'font-normal',
    );
  });

  it('renders read notification without dot and without bold title', () => {
    render(<NotificationCard notification={build({ isRead: true })} />);

    expect(screen.getByTestId('notification-dot')).toHaveClass('invisible');
    expect(screen.getByTestId('notification-title')).toHaveClass('font-normal');
    expect(screen.getByTestId('notification-title')).not.toHaveClass(
      'font-semibold',
    );
  });

  it.each(['created', 'updated', 'deleted', 'other'])(
    'hides the dot for read %s events',
    (eventName) => {
      render(
        <NotificationCard notification={build({ eventName, isRead: true })} />,
      );

      expect(screen.getByTestId('notification-dot')).toHaveClass('invisible');
    },
  );

  it('treats null isRead as unread', () => {
    render(<NotificationCard notification={build({ isRead: null })} />);

    expect(screen.getByTestId('notification-dot')).not.toHaveClass('invisible');
    expect(screen.getByTestId('notification-title')).toHaveClass(
      'font-semibold',
    );
  });
});
