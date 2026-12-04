import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { NotificationCard } from './NotificationCard';
import { useTheme } from '@modules/themes/_hooks/useTheme';
import type { NotificationEvent } from '@modules/notifications/_types';

jest.mock('@taskwell/ui', () => ({
  Icon: jest.fn(({ name, title }: any) => (
    <i
      data-testid="mock-icon"
      data-name={name}
      title={title}
    />
  )),
}));

jest.mock('@modules/themes/_hooks/useTheme', () => ({
  useTheme: jest.fn(),
}));

const useThemeMock = useTheme as jest.Mock;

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

const defaultTheme = {
  theme: { id: 'light', name: 'Light', variant: 'light' as const },
  setTheme: jest.fn(),
  availableThemes: [],
};

beforeEach(() => {
  useThemeMock.mockReturnValue(defaultTheme);
});

afterEach(() => {
  cleanup();
});

describe('NotificationCard', () => {
  it('renders title, entity id, X button, and compact 400x80 card', () => {
    const onClose = jest.fn();
    render(
      <NotificationCard
        notification={dto()}
        onClose={onClose}
      />,
    );

    const card = screen.getByTestId('notification-card-1');
    expect(card).toHaveClass('w-[400px]');
    expect(card).toHaveClass('h-[80px]');
    expect(card).toHaveClass('rounded-lg');
    expect(screen.getByTestId('notification-title')).toHaveTextContent(
      'Task name',
    );
    expect(screen.getByText('task #42')).toBeInTheDocument();
    const close = within(card).getByTestId('close-button');
    expect(close).toHaveAttribute('aria-label', 'Dismiss notification');
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(close);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith(1);
  });

  it('applies theme-aware surface, text, and border styling', () => {
    render(<NotificationCard notification={dto()} />);
    const card = screen.getByTestId('notification-card-1');
    expect(card).toHaveClass('bg-[var(--ts-color-surface)]');
    expect(card).toHaveClass('text-[var(--ts-color-text)]');
    expect(card).toHaveClass('border');
    expect(card).toHaveClass('border-[var(--ts-color-border)]');
    expect(useThemeMock).toHaveBeenCalled();
  });

  it('colors created events green', () => {
    render(<NotificationCard notification={dto({ title: 'Task created' })} />);
    expect(screen.getByTestId('notification-card-1')).toHaveClass(
      'border-l-green-500',
    );
  });

  it('colors updated events orange', () => {
    render(<NotificationCard notification={dto({ title: 'Task updated' })} />);
    expect(screen.getByTestId('notification-card-1')).toHaveClass(
      'border-l-orange-500',
    );
  });

  it('colors deleted events red', () => {
    render(<NotificationCard notification={dto({ title: 'Task deleted' })} />);
    expect(screen.getByTestId('notification-card-1')).toHaveClass(
      'border-l-red-500',
    );
  });

  it('colors unknown events blue', () => {
    render(
      <NotificationCard notification={dto({ title: 'CSV download ready' })} />,
    );
    expect(screen.getByTestId('notification-card-1')).toHaveClass(
      'border-l-blue-500',
    );
  });

  it('uses darker accent shades on the dark theme', () => {
    useThemeMock.mockReturnValue({
      theme: { id: 'dark', name: 'Dark', variant: 'dark' as const },
      setTheme: jest.fn(),
      availableThemes: [],
    });
    render(<NotificationCard notification={dto({ title: 'Task created' })} />);
    expect(screen.getByTestId('notification-card-1')).toHaveClass(
      'border-l-green-400',
    );
    expect(screen.getByTestId('notification-card-1')).not.toHaveClass(
      'border-l-green-500',
    );
  });

  describe('auto-close timer', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('starts a per-card 2-second timer on mount', () => {
      const onClose = jest.fn();
      render(
        <NotificationCard
          notification={dto()}
          onClose={onClose}
        />,
      );

      act(() => jest.advanceTimersByTime(1999));
      expect(onClose).not.toHaveBeenCalled();

      act(() => jest.advanceTimersByTime(1));
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledWith(1);
    });

    it('closes each card independently', () => {
      const onCloseA = jest.fn();
      const onCloseB = jest.fn();
      render(
        <>
          <NotificationCard
            notification={dto({ id: 1 })}
            onClose={onCloseA}
          />
          <NotificationCard
            notification={dto({ id: 2 })}
            onClose={onCloseB}
          />
        </>,
      );

      act(() => jest.advanceTimersByTime(2000));
      expect(onCloseA).toHaveBeenCalledTimes(1);
      expect(onCloseA).toHaveBeenCalledWith(1);
      expect(onCloseB).toHaveBeenCalledTimes(1);
      expect(onCloseB).toHaveBeenCalledWith(2);
    });

    it('dismissing one card does not stop the other card timer', () => {
      const onCloseA = jest.fn();
      const onCloseB = jest.fn();
      render(
        <>
          <NotificationCard
            notification={dto({ id: 1 })}
            onClose={onCloseA}
          />
          <NotificationCard
            notification={dto({ id: 2 })}
            onClose={onCloseB}
          />
        </>,
      );

      const cardA = screen.getByTestId('notification-card-1');
      fireEvent.click(within(cardA).getByTestId('close-button'));
      expect(onCloseA).toHaveBeenCalledWith(1);
      expect(onCloseB).not.toHaveBeenCalled();

      act(() => jest.advanceTimersByTime(2000));
      expect(onCloseB).toHaveBeenCalledTimes(1);
      expect(onCloseB).toHaveBeenCalledWith(2);
    });

    it('suspends the timer while hovered and resumes after mouse leave', () => {
      const onClose = jest.fn();
      const { rerender } = render(
        <NotificationCard
          notification={dto()}
          isSuspended
          onClose={onClose}
        />,
      );

      act(() => jest.advanceTimersByTime(2000));
      expect(onClose).not.toHaveBeenCalled();

      rerender(
        <NotificationCard
          notification={dto()}
          onClose={onClose}
        />,
      );
      act(() => jest.advanceTimersByTime(2000));
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledWith(1);
    });

    it('preserves remaining time across suspend and resume', () => {
      const onClose = jest.fn();
      const { rerender } = render(
        <NotificationCard
          notification={dto()}
          onClose={onClose}
        />,
      );

      act(() => jest.advanceTimersByTime(500));

      rerender(
        <NotificationCard
          notification={dto()}
          isSuspended
          onClose={onClose}
        />,
      );
      act(() => jest.advanceTimersByTime(10000));

      rerender(
        <NotificationCard
          notification={dto()}
          onClose={onClose}
        />,
      );
      act(() => jest.advanceTimersByTime(1499));
      expect(onClose).not.toHaveBeenCalled();

      act(() => jest.advanceTimersByTime(1));
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledWith(1);
    });
  });
});
