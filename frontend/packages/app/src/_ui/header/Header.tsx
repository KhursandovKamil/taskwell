import { useDispatch, useSelector } from 'react-redux';
import { Icon, Button } from '@ui';
import { ThemeSwitcher } from '../../components/ThemeSwitcher';
import { toggleCreateTask } from '../../_slices';
import type { RootState } from '../../store';

/**
 * Responsive application header.
 *
 * - Top left: menu icon (global navigation is wired up by a later ticket).
 * - Top right: `+ Create task` button; toggles `ui.createTaskOpen` in Redux
 *   which renders the create-task SidePopup (ticket 07).
 *
 * Layout adapts to screen size with Tailwind responsive classes: the title is
 * hidden below `sm` and the groups stack on extra-small screens.
 */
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
          className="rounded-md p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-400"
        >
          <Icon name="list" size={20} title="Menu" />
        </button>
        <span className="hidden sm:block font-semibold tracking-wide text-gray-900">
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
