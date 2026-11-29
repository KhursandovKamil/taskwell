import { useDispatch } from 'react-redux';
import { useState } from 'react';
import { SidePopup } from '@ui';
import { apiClient } from '../api';
import { closeCreateTask, taskAdded } from '../_slices';
import type { TaskDTO } from '../_types';
import { CreateTaskForm, type CreateTaskValues } from './CreateTaskForm';

export type CreateTaskPopupProps = {
  /** Controlled by the header `+ Create task` button via `ui.createTaskOpen`. */
  open: boolean;
  onClose: () => void;
};

/**
 * Molecule: create-task side popup container.
 *
 * Renders the @ui SidePopup (500px panel anchored to the right edge) around
 * CreateTaskForm. On valid submission it POSTs the form values to
 * `POST /api/tasks` via the shared axios client, closes the popup and
 * dispatches `taskAdded` so the tasks table (ticket 06) can render the new
 * task.
 */
export const CreateTaskPopup = ({ open, onClose }: CreateTaskPopupProps) => {
  const dispatch = useDispatch();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async (values: CreateTaskValues) => {
    setSubmitError(null);
    try {
      const response = await apiClient.post('/api/tasks', {
        name: values.name.trim(),
        description: values.description.trim() || undefined,
        checklistItems: values.checklistItems
          .map((item) => item.trim())
          .filter((item) => item.length > 0),
      });
      const created: TaskDTO = response.data;
      dispatch(closeCreateTask());
      dispatch(taskAdded(created));
    } catch (error) {
      const message =
        error !== null &&
        typeof error === 'object' &&
        'response' in error &&
        error.response !== null &&
        typeof error.response === 'object' &&
        'data' in error.response &&
        error.response.data !== null &&
        typeof error.response.data === 'object' &&
        'message' in error.response.data
          ? String(error.response.data.message)
          : null;
      setSubmitError(message ?? 'Failed to create the task. Please try again.');
    }
  };

  return (
    <SidePopup open={open} onClose={onClose} title="Create task">
      <CreateTaskForm onSubmit={handleSubmit} submitError={submitError} />
    </SidePopup>
  );
};

CreateTaskPopup.displayName = 'CreateTaskPopup';
