import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Button, Modal } from '@taskwell/ui';
import { apiClient } from '@api/client';
import { tasksSlice } from '@modules/tasks/_slices';
import { TaskPopup } from '@modules/tasks/details/TaskPopup';
import type { TaskDTO } from '@modules/tasks/_types';

export interface TaskRowModalsProps {
  viewOpen: boolean;
  viewTaskId: number | null;
  onViewClose: () => void;
  editTaskId: number | null;
  onEditClose: () => void;
  deleteConfirmOpen: boolean;
  deleteTaskId: number | null;
  onDeleteCancel: () => void;
  onDeleteConfirm: () => void;
  onRefetch: () => void;
}

export const TaskRowModals = ({
  viewOpen,
  viewTaskId,
  onViewClose,
  editTaskId,
  onEditClose,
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

  useEffect(() => {
    setEditTask(null);
    setEditError(null);

    if (editTaskId == null) {
      setEditLoading(false);
      return;
    }

    let cancelled = false;
    setEditLoading(true);

    apiClient
      .get<TaskDTO>(`/api/tasks/${editTaskId}`)
      .then((response) => {
        if (!cancelled) {
          setEditTask(response.data);
          setEditLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setEditError(
            err instanceof Error ? err.message : 'Failed to load task.',
          );
          setEditLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [editTaskId]);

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
        open={editTask != null || editLoading || editError != null}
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
