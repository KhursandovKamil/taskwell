import { TaskStatus, ALL_STATUS_FILTER } from '@modules/tasks/_types';
import { TaskStatusesDropdown } from '@modules/tasks/_ui/TaskStatusesDropdown';

export interface TasksTableFilterProps {
  status: TaskStatus | typeof ALL_STATUS_FILTER;
  onStatusChange: (status: TaskStatus | typeof ALL_STATUS_FILTER) => void;
}

export const TasksTableFilter = ({
  status,
  onStatusChange,
}: TasksTableFilterProps) => (
  <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
    <label className="text-xs font-medium text-[var(--ts-color-text-muted)] hidden sm:block">
      Status
    </label>
    <TaskStatusesDropdown
      status={status}
      onStatusChange={onStatusChange}
      toggleTestId="quick-filter-status"
      toggleClassName="w-full sm:w-auto"
    />
  </div>
);
