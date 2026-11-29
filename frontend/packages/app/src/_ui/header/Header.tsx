import { useDispatch, useSelector } from 'react-redux';
import { Icon, Button } from '@ui';
import { ThemeSwitcher } from '../../components/ThemeSwitcher';
import { toggleCreateTask } from '../../_slices';
import type { RootState } from '../../store';

export const Header = () => {
  const dispatch = useDispatch();
  const createTaskOpen = useSelector((state: RootState) => state.ui.createTaskOpen);

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-1 sm:gap-2">
        <button
          type="button"
          aria-label="Open main menu"
          aria-expanded="false"
          className="rounded-md p-2 text-[var(--ts-color-text-muted)] hover:text-[var(--ts-color-text)] hover:bg-[var(--ts-color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--ts-color-border)]"
        >
          <Icon name="list" size={20} title="Menu" />
        </button>
        <span className="hidden sm:block font-semibold tracking-wide text-[var(--ts-color-text)]">
          Taskwell
        </span>
      </div>
      <div className="flex items-center gap-2">
        <ThemeSwitcher />
        <Button
          variant="primary"
          size="sm"
          onClick={() => dispatch(toggleCreateTask())}
          aria-expanded={createTaskOpen}
        >
          + Create task
        </Button>
      </div>
    </div>
  );
};

Header.displayName = 'Header';
