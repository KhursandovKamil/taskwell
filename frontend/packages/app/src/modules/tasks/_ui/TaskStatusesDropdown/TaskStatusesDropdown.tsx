import { Button, Dropdown as UiDropdown } from '@taskwell/ui';
import { TaskStatus, ALL_STATUS_FILTER } from '@modules/tasks/_types';
import { StatusBadge } from '@modules/tasks/_ui/StatusBadge';

type StatusFilter = TaskStatus | typeof ALL_STATUS_FILTER;

const STATUS_OPTIONS: StatusFilter[] = [
  ALL_STATUS_FILTER,
  TaskStatus.TODO,
  TaskStatus.IN_PROGRESS,
  TaskStatus.DONE,
];

export interface TaskStatusesDropdownProps {
  status: StatusFilter;
  onStatusChange: (status: StatusFilter) => void;
  toggleTestId?: string;
  toggleClassName?: string;
}

export const TaskStatusesDropdown = ({
  status,
  onStatusChange,
  toggleTestId,
  toggleClassName,
}: TaskStatusesDropdownProps) => (
  <UiDropdown>
    <UiDropdown.Toggle
      as={Button}
      variant="outline"
      data-testid={toggleTestId}
      className={toggleClassName}
    >
      <StatusBadge status={status} />
    </UiDropdown.Toggle>
    <UiDropdown.Menu>
      {STATUS_OPTIONS.map((option) => (
        <UiDropdown.Item
          key={option}
          onClick={() => onStatusChange(option)}
        >
          <StatusBadge status={option} />
        </UiDropdown.Item>
      ))}
    </UiDropdown.Menu>
  </UiDropdown>
);
