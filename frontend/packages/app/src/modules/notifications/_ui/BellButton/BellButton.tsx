import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Icon } from '@taskwell/ui';
import type { RootState } from '@store/store';
import { MAX_UNREAD_DISPLAY } from '@modules/notifications/_consts';

export const BellButton = () => {
  const navigate = useNavigate();
  const unreadCount = useSelector(
    (state: RootState) => state['@notifications/notifications'].unreadCount,
  );

  const displayCount =
    unreadCount > MAX_UNREAD_DISPLAY
      ? `${MAX_UNREAD_DISPLAY}+`
      : String(unreadCount);

  const handleClick = () => {
    navigate('/notifications');
  };

  return (
    <button
      type="button"
      aria-label="Notifications"
      data-testid="bell-button"
      className="relative rounded-md p-2 text-[var(--ts-color-text-muted)] hover:text-[var(--ts-color-text)] hover:bg-[var(--ts-color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--ts-color-border)]"
      onClick={handleClick}
    >
      <Icon
        name="bell"
        size={20}
        title="Notifications"
      />
      {unreadCount >= 1 && (
        <span
          data-testid="unread-counter"
          className="absolute top-0 right-0 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs text-white font-bold leading-none pointer-events-none"
        >
          {displayCount}
        </span>
      )}
    </button>
  );
};

BellButton.displayName = 'BellButton';
