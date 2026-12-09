import { Dropdown, Icon } from '@taskwell/ui';
import { apiClient } from '@api/client';
import { TaskStatus } from '@modules/tasks/_types';
import type { TaskDTO, TaskListDTO } from '@modules/tasks/_types';

export interface TaskDropdownMenuProps {
  task: TaskListDTO;
  show: boolean;
  onToggle: (show: boolean) => void;
  onView: (task: TaskListDTO) => void;
  onTaskChanged: () => void;
  onEditStart: () => void;
  onEditLoaded: (task: TaskDTO) => void;
  onEditError: (message: string) => void;
  onDeleteRequest: (task: TaskListDTO) => void;
}

export const TaskDropdownMenu = ({
  task,
  show,
  onToggle,
  onView,
  onTaskChanged,
  onEditStart,
  onEditLoaded,
  onEditError,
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

  const handleEdit = () => {
    onEditStart();

    apiClient
      .get<TaskDTO>(`/api/tasks/${task.id}`)
      .then((response) => onEditLoaded(response.data))
      .catch((err) =>
        onEditError(
          err instanceof Error ? err.message : 'Failed to load task.',
        ),
      );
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
        <Dropdown.Item onClick={handleEdit}>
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
        <Dropdown.Item onClick={handleDelete}>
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
