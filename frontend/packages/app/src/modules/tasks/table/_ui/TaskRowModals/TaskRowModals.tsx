import { useCallback, useImperativeHandle, useState, type Ref } from 'react';
import { useSelector } from 'react-redux';
import { Button, Modal } from '@taskwell/ui';
import { tasksSlice } from '@modules/tasks/_slices';
import { TaskPopup } from '@modules/tasks/details/TaskPopup';
import type { TaskDTO } from '@modules/tasks/_types';

export interface TaskRowModalsHandle {
  startEdit: () => void;
  finishEditLoad: (task: TaskDTO) => void;
  failEditLoad: (message: string) => void;
}

export interface TaskRowModalsProps {
  ref?: Ref<TaskRowModalsHandle>;
  viewOpen: boolean;
  viewTaskId: number | null;
  onViewClose: () => void;
  deleteConfirmOpen: boolean;
  deleteTaskId: number | null;
  onDeleteCancel: () => void;
  onDeleteConfirm: () => void;
  onRefetch: () => void;
}

export const TaskRowModals = ({
  ref,
  viewOpen,
  viewTaskId,
  onViewClose,
  deleteConfirmOpen,
  deleteTaskId,
  onDeleteCancel,
  onDeleteConfirm,
  onRefetch,
}: TaskRowModalsProps) => {
  const selectedTask = useSelector(tasksSlice.selectors.selectedTask);
  const taskLoading = useSelector(tasksSlice.selectors.taskLoading);
  const taskError = useSelector(tasksSlice.selectors.taskError);
  const [editTask, setEditTask] = useState<TaskDTO | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const onEditClose = useCallback(() => {
    setEditTask(null);
    setEditLoading(false);
    setEditError(null);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      startEdit: () => {
        setEditLoading(true);
        setEditError(null);
      },
      finishEditLoad: (task) => {
        setEditTask(task);
        setEditLoading(false);
      },
      failEditLoad: (message) => {
        setEditError(message);
        setEditLoading(false);
      },
    }),
    [],
  );

  return (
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
};
