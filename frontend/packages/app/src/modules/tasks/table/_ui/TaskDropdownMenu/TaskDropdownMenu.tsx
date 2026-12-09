import { Dropdown, Icon } from '@taskwell/ui';
import { apiClient } from '@api/client';
import { TaskStatus } from '@modules/tasks/_types';
import type { TaskListDTO } from '@modules/tasks/_types';

export interface TaskDropdownMenuProps {
  task: TaskListDTO;
  show: boolean;
  onToggle: (show: boolean) => void;
  onView: (task: TaskListDTO) => void;
  onTaskChanged: () => void;
  onEdit: (task: TaskListDTO) => void;
  onDeleteRequest: (task: TaskListDTO) => void;
}

export const TaskDropdownMenu = ({
  task,
  show,
  onToggle,
  onView,
  onTaskChanged,
  onEdit,
  onDeleteRequest,
}: TaskDropdownMenuProps) => {
  const handleChangeStatus = (newStatus: TaskStatus) => {
    apiClient
      .put(`/api/tasks/${task.id}`, {
        name: task.name,
        description: task.description,
        status: newStatus,
      })
      .then(() => onTaskChanged())
      .catch((err) => {
        console.error(err.message || 'Failed to update the task status.');
      });
  };

  const handleDelete = () => onDeleteRequest(task);

  return (
    <Dropdown
      show={show}
      onToggle={onToggle}
    >
      <Dropdown.Toggle
        variant="link"
        size="sm"
        className="p-1 text-[var(--ts-color-text-muted)]"
        aria-label={`Actions for ${task.name}`}
      >
        <Icon
          name="three-dots-vertical"
          size={16}
        />
      </Dropdown.Toggle>

      <Dropdown.Menu
        renderOnMount
        popperConfig={{ strategy: 'fixed' }}
      >
        <Dropdown.Item onClick={() => onView(task)}>
          <Icon
            name="search"
            size={13}
            className="mr-1"
            aria-hidden="true"
          />
          View
        </Dropdown.Item>
        <Dropdown.Item
          onClick={() =>
            handleChangeStatus(
              task.status === TaskStatus.DONE
                ? TaskStatus.TODO
                : TaskStatus.DONE,
            )
          }
        >
          {task.status === TaskStatus.DONE ? (
            <>
              <Icon
                name="arrow-repeat"
                size={13}
                className="mr-1"
                aria-hidden="true"
              />
              Reopen
            </>
          ) : (
            <>
              <Icon
                name="check-lg"
                size={13}
                className="mr-1"
                aria-hidden="true"
              />
              Mark done
            </>
          )}
        </Dropdown.Item>
        <Dropdown.Item onClick={() => onEdit(task)}>
          <Icon
            name="pencil"
            size={13}
            className="mr-1"
            aria-hidden="true"
          />
          Edit
        </Dropdown.Item>
        <div
          role="separator"
          className="dropdown-divider"
        />
        <Dropdown.Item
          onClick={handleDelete}
          className="!text-[var(--ts-color-danger)] hover:!bg-[var(--ts-color-danger)]/10 hover:!text-[var(--ts-color-danger)] focus:!bg-[var(--ts-color-danger)]/10 focus:!text-[var(--ts-color-danger)] active:!bg-[var(--ts-color-danger)]/10 active:!text-[var(--ts-color-danger)]"
        >
          <Icon
            name="trash-fill"
            size={13}
            className="mr-1"
            aria-hidden="true"
          />
          Delete
        </Dropdown.Item>
      </Dropdown.Menu>
    </Dropdown>
  );
};
