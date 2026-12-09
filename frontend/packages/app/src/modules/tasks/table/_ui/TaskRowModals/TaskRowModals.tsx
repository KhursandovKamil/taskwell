import { Button, Modal } from '@taskwell/ui';
import { TaskPopup } from '@modules/tasks/details/TaskPopup';
import type { TaskDTO } from '@modules/tasks/_types';

export interface TaskRowModalsProps {
  viewOpen: boolean;
  viewTaskId: number | null;
  selectedTask: TaskDTO | null | undefined;
  taskLoading: boolean;
  taskError: string | null;
  onViewClose: () => void;
  deleteConfirmOpen: boolean;
  deleteTaskId: number | null;
  onDeleteCancel: () => void;
  onDeleteConfirm: () => void;
  editTask: TaskDTO | null;
  editLoading: boolean;
  editError: string | null;
  onEditClose: () => void;
  onRefetch: () => void;
}

export const TaskRowModals = ({
  viewOpen,
  viewTaskId,
  selectedTask,
  taskLoading,
  taskError,
  onViewClose,
  deleteConfirmOpen,
  deleteTaskId,
  onDeleteCancel,
  onDeleteConfirm,
  editTask,
  editLoading,
  editError,
  onEditClose,
  onRefetch,
}: TaskRowModalsProps) => (
  <>
    <TaskPopup
      open={viewOpen}
      onClose={onViewClose}
      mode="view"
      taskId={viewTaskId}
      task={selectedTask}
      loading={taskLoading}
      error={taskError}
      onRefetch={onRefetch}
    />

    <Modal
      show={deleteConfirmOpen}
      onHide={onDeleteCancel}
    >
      <Modal.Header closeButton>
        <Modal.Title>Delete task</Modal.Title>
      </Modal.Header>
      <Modal.Body>Are you sure you want to delete this task?</Modal.Body>
      <Modal.Footer>
        <Button
          variant="outline"
          onClick={onDeleteCancel}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={onDeleteConfirm}
          disabled={deleteTaskId == null}
        >
          Delete
        </Button>
      </Modal.Footer>
    </Modal>

    <TaskPopup
      open={editTask != null}
      onClose={onEditClose}
      mode="edit"
      task={editTask ?? undefined}
      loading={editLoading}
      error={editError}
      onRefetch={onRefetch}
    />
  </>
);
