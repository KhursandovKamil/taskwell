import { useSelector } from 'react-redux';
import { Button } from '@taskwell/ui';
import { selectIsAuthenticated } from '@modules/auth/_slices/authSlice';
import { ThemeSwitcher } from './ThemeSwitcher';
import { NavMenu } from './NavMenu';
import { useLogout } from '@hooks/useLogout';
import { BellButton } from '@modules/notifications/_ui';

export interface AppHeaderProps {
  isOpen: boolean;
  onToggle: () => void;
}

export const AppHeader = ({ isOpen, onToggle }: AppHeaderProps) => {
  const isAuthenticated = useSelector(selectIsAuthenticated);

  const handleLogout = useLogout();

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-1 sm:gap-2">
        <NavMenu />
        <span className="hidden sm:block font-semibold tracking-wide text-[var(--ts-color-text)]">
          Taskwell
        </span>
      </div>
      <div className="flex items-center gap-2">
        <ThemeSwitcher />
        <BellButton />
        <Button
          variant="primary"
          onClick={onToggle}
          aria-expanded={isOpen}
        >
          + Create task
        </Button>
        {isAuthenticated && (
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-md px-2 py-1 text-sm text-[var(--ts-color-text-muted)] hover:text-[var(--ts-color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--ts-color-border)]"
          >
            Logout
          </button>
        )}
      </div>
    </div>
  );
};

AppHeader.displayName = 'AppHeader';
