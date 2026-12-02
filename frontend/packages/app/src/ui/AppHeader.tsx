import { Icon, Button } from '@taskwell/ui';
import { ThemeSwitcher } from './ThemeSwitcher';
import { BellButton } from '@modules/notifications/_ui';

export interface AppHeaderProps {
  isOpen: boolean;
  onToggle: () => void;
}

export const AppHeader = ({ isOpen, onToggle }: AppHeaderProps) => {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-1 sm:gap-2">
        <button
          type="button"
          aria-label="Open main menu"
          aria-expanded="false"
          className="rounded-md p-2 text-[var(--ts-color-text-muted)] hover:text-[var(--ts-color-text)] hover:bg-[var(--ts-color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--ts-color-border)]"
        >
          <Icon
            name="list"
            size={20}
            title="Menu"
          />
        </button>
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
      </div>
    </div>
  );
};

AppHeader.displayName = 'AppHeader';
