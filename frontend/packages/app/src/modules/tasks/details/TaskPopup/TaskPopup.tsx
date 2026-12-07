import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Header, SidePopup, Button, type SidePopupProps } from '@taskwell/ui';
import { apiClient } from '@api/client';
import { tasksSlice } from '@modules/tasks/_slices';
import type { TaskDTO } from '@modules/tasks/_types';
import { toTaskListDTO } from '@modules/tasks/_types';
import {
  CreateTaskForm,
  type CreateTaskValues,
} from '@modules/tasks/create/CreateTaskForm';
import { StatusBadge } from '@modules/tasks/_ui/StatusBadge';

type TaskPopupMode = 'create' | 'view' | 'edit';

export type TaskPopupProps = {
  open: boolean;
  onClose: () => void;
  mode: TaskPopupMode;

  taskId?: number | null;

  task?: TaskDTO | null;

  loading?: boolean;

  error?: string | null;

  onRefetch?: () => void;
};

const MODE_TITLE: Record<TaskPopupMode, string> = {
  create: 'Create task',
  view: 'Task details',
  edit: 'Edit task',
};

const MODE_ANIMATION: Record<TaskPopupMode, SidePopupProps['animation']> = {
  create: 'slide-right',
  view: 'fade',
  edit: 'slide-right',
};

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '-';
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

const TaskCreate = ({
  open,
  onClose,
  onRefetch,
}: {
  open: boolean;
  onClose: () => void;
  onRefetch?: () => void;
}) => {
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
      onClose();
      dispatch(tasksSlice.actions.taskAdded(toTaskListDTO(created)));
      onRefetch?.();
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
    <CreateTaskForm
      onSubmit={handleSubmit}
      submitError={submitError}
    />
  );
};

TaskCreate.displayName = 'TaskCreate';

const TaskView = ({
  open,
  taskId,
  onClose,
  task,
  loading,
  error,
  onRefetch,
}: {
  open: boolean;
  taskId: number | null;
  onClose: () => void;
  task: TaskDTO | null;
  loading: boolean;
  error: string | null;
  onRefetch: () => void;
}) => {
  const dispatch = useDispatch();

  const prevOpenRef = useRef(false);
  const prevTaskIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open || taskId == null) {
      prevOpenRef.current = false;
      prevTaskIdRef.current = null;
      return;
    }

    if (prevOpenRef.current === open && prevTaskIdRef.current === taskId) {
      return;
    }

    prevOpenRef.current = open;
    prevTaskIdRef.current = taskId;
    dispatch(tasksSlice.actions.fetchTaskById({ id: taskId }));
  }, [open, taskId, dispatch]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  if (!open) return null;

  return (
    <>
      {loading && !task ? (
        <p className="text-[var(--ts-color-text-muted)]">
          Loading task details…
        </p>
      ) : error ? (
        <div className="rounded bg-red-50 border border-red-200 p-3 text-sm text-red-800">
          {error}
          <Button
            variant="outline"
            size="sm"
            onClick={handleClose}
          >
            Close
          </Button>
        </div>
      ) : task ? (
        <>
          <dl className="space-y-3">
            <div className="grid grid-cols-3 gap-4">
              <dt className="text-sm font-medium text-[var(--ts-color-text-muted)]">
                Name
              </dt>
              <dd className="text-sm text-[var(--ts-color-text)] col-span-2">
                {task.name}
              </dd>
              <dt className="text-sm font-medium text-[var(--ts-color-text-muted)]">
                Status
              </dt>
              <dd className="col-span-2">
                <StatusBadge status={task.status} />
              </dd>
              <dt className="text-sm font-medium text-[var(--ts-color-text-muted)]">
                Created on
              </dt>
              <dd className="text-sm text-[var(--ts-color-text)] col-span-2">
                {formatDateTime(task.insertedOn)}
              </dd>
              <dt className="text-sm font-medium text-[var(--ts-color-text-muted)]">
                Updated on
              </dt>
              <dd className="text-sm text-[var(--ts-color-text)] col-span-2">
                {formatDateTime(task.updatedOn)}
              </dd>
            </div>
          </dl>

          {task.description ? (
            <>
              <Header
                size={3}
                className="mt-6 mb-2 text-sm font-semibold text-[var(--ts-color-text-muted)] uppercase tracking-wider"
              >
                Description
              </Header>
              <p className="text-sm text-[var(--ts-color-text)]">
                {task.description}
              </p>
            </>
          ) : null}

          <Header
            size={3}
            className="mt-6 mb-2 text-sm font-semibold text-[var(--ts-color-text-muted)] uppercase tracking-wider"
          >
            Checklist items
          </Header>
          {task.checklistItems.length === 0 ? (
            <p className="text-sm text-[var(--ts-color-text-muted)]">
              No checklist items.
            </p>
          ) : (
            <ul className="list-disc list-inside space-y-1 text-sm text-[var(--ts-color-text)]">
              {task.checklistItems.map((item) => (
                <li key={item.id}>
                  {item.isCompleted ? '(✓) ' : ''}
                  {item.title}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={handleClose}
            >
              Close
            </Button>
          </div>
        </>
      ) : null}
    </>
  );
};

TaskView.displayName = 'TaskView';

const TaskEdit = ({
  open,
  task,
  onClose,
  onRefetch,
}: {
  open: boolean;
  task: TaskDTO | null;
  onClose: () => void;
  onRefetch: () => void;
}) => {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async (values: CreateTaskValues) => {
    if (task == null) return;
    setSubmitError(null);
    try {
      await apiClient.put(`/api/tasks/${task.id}`, {
        name: values.name.trim(),
        description: values.description.trim() || undefined,
        status: values.status,
        checklistItems: values.checklistItems
          .map((item) => item.trim())
          .filter((item) => item.length > 0),
      });
      onClose();
      onRefetch();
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
      setSubmitError(message ?? 'Failed to update the task. Please try again.');
    }
  };

  if (!open || task == null) return null;

  const initialValues: CreateTaskValues = {
    name: task.name,
    description: task.description,
    checklistItems: task.checklistItems.map((item) => item.title),
    status: task.status,
  };

  return (
    <CreateTaskForm
      onSubmit={handleSubmit}
      submitError={submitError}
      initialValues={initialValues}
      status={task.status}
      submitLabel="Save changes"
    />
  );
};

TaskEdit.displayName = 'TaskEdit';

export const TaskPopup = ({
  open,
  onClose,
  mode,
  taskId,
  task,
  loading,
  error,
  onRefetch,
}: TaskPopupProps) => {
  return (
    <SidePopup
      open={open}
      onClose={onClose}
      title={MODE_TITLE[mode]}
      animation={MODE_ANIMATION[mode]}
    >
      {mode === 'create' ? (
        <TaskCreate
          open={open}
          onClose={onClose}
          onRefetch={onRefetch}
        />
      ) : mode === 'edit' ? (
        <TaskEdit
          open={open}
          task={task ?? null}
          onClose={onClose}
          onRefetch={onRefetch ?? (() => {})}
        />
      ) : (
        <TaskView
          open={open}
          taskId={taskId ?? null}
          onClose={onClose}
          task={task ?? null}
          loading={loading ?? false}
          error={error ?? null}
          onRefetch={onRefetch ?? (() => {})}
        />
      )}
    </SidePopup>
  );
};

TaskPopup.displayName = 'TaskPopup';
