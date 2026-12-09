import { Button } from '@taskwell/ui';
import { ThemeSwitcher } from '@modules/themes/_ui/ThemeSwitcher';
import { NavMenu } from './NavMenu';
import { BellButton } from '@modules/notifications/_ui';

export interface AppHeaderProps {
  isOpen: boolean;
  onToggle: () => void;
}

export const AppHeader = ({ isOpen, onToggle }: AppHeaderProps) => {
  return (
    <div className="flex flex-auto items-center justify-between">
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
      </div>
    </div>
  );
};

AppHeader.displayName = 'AppHeader';
