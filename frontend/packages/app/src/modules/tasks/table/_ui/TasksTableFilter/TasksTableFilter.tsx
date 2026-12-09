import { Button, Dropdown } from '@taskwell/ui';
import { TaskStatus, ALL_STATUS_FILTER } from '@modules/tasks/_types';
import { StatusBadge } from '@modules/tasks/_ui/StatusBadge';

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
    <Dropdown>
      <Dropdown.Toggle
        as={Button}
        variant="outline"
        data-testid="quick-filter-status"
        className="w-full sm:w-auto"
      >
        <StatusBadge status={status} />
      </Dropdown.Toggle>
      <Dropdown.Menu>
        <Dropdown.Item onClick={() => onStatusChange(ALL_STATUS_FILTER)}>
          <StatusBadge status={ALL_STATUS_FILTER} />
        </Dropdown.Item>
        <Dropdown.Item onClick={() => onStatusChange(TaskStatus.TODO)}>
          <StatusBadge status={TaskStatus.TODO} />
        </Dropdown.Item>
        <Dropdown.Item onClick={() => onStatusChange(TaskStatus.IN_PROGRESS)}>
          <StatusBadge status={TaskStatus.IN_PROGRESS} />
        </Dropdown.Item>
        <Dropdown.Item onClick={() => onStatusChange(TaskStatus.DONE)}>
          <StatusBadge status={TaskStatus.DONE} />
        </Dropdown.Item>
      </Dropdown.Menu>
    </Dropdown>
  </div>
);
