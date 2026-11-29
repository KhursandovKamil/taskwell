import { useCallback, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { SidePopup, Button } from '@ui';
import type { RootState } from '../store';
import type { TaskDTO } from '../_types';
import { fetchTaskById } from '../_slices';

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '-';
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

type TaskDetailsPopupProps = {
  open: boolean;
  taskId: number | null;
  onClose: () => void;
  task: TaskDTO | null;
  loading: boolean;
  error: string | null;
  onRefetch: () => void;
};

export const TaskDetailsPopup = ({
  open,
  taskId,
  onClose,
  task,
  loading,
  error,
  onRefetch,
}: TaskDetailsPopupProps) => {
  const dispatch = useDispatch();

  useEffect(() => {
    if (open && taskId != null) {
      dispatch(fetchTaskById({ id: taskId }));
    }
  }, [open, taskId, dispatch]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  if (!open) return null;

  return (
    <SidePopup open={open} onClose={handleClose} title="Task details">
      {loading && !task ? (
        <p className="text-[var(--ts-color-text-muted)]">Loading task details…</p>
      ) : error ? (
        <div className="rounded bg-red-50 border border-red-200 p-3 text-sm text-red-800">
          {error}
          <Button variant="outline" size="sm" onClick={handleClose}>
            Close
          </Button>
        </div>
      ) : task ? (
        <>
          <dl className="space-y-3">
            <div className="grid grid-cols-3 gap-4">
              <dt className="text-sm font-medium text-[var(--ts-color-text-muted)]">Name</dt>
              <dd className="text-sm text-[var(--ts-color-text)] col-span-2">
                {task.name}
              </dd>
              <dt className="text-sm font-medium text-[var(--ts-color-text-muted)]">Status</dt>
              <dd className="text-sm text-[var(--ts-color-text)] col-span-2">
                {task.status === 'TODO' ? 'To do' : task.status === 'DONE' ? 'Done' : task.status}
              </dd>
              <dt className="text-sm font-medium text-[var(--ts-color-text-muted)]">Created on</dt>
              <dd className="text-sm text-[var(--ts-color-text)] col-span-2">
                {formatDateTime(task.createdOn)}
              </dd>
              <dt className="text-sm font-medium text-[var(--ts-color-text-muted)]">Updated on</dt>
              <dd className="text-sm text-[var(--ts-color-text)] col-span-2">
                {formatDateTime(task.updatedOn)}
              </dd>
            </div>
          </dl>

          {task.description ? (
            <>
              <h3 className="mt-6 mb-2 text-sm font-semibold text-[var(--ts-color-text-muted)] uppercase tracking-wider">
                Description
              </h3>
              <p className="text-sm text-[var(--ts-color-text)]">{task.description}</p>
            </>
          ) : null}

          <h3 className="mt-6 mb-2 text-sm font-semibold text-[var(--ts-color-text-muted)] uppercase tracking-wider">
            Checklist items
          </h3>
          {task.checklistItems.length === 0 ? (
            <p className="text-sm text-[var(--ts-color-text-muted)]">No checklist items.</p>
          ) : (
            <ul className="list-disc list-inside space-y-1 text-sm text-[var(--ts-color-text)]">
              {task.checklistItems.map((item) => (
                <li key={item.id}>
                  {item.isCompleted ? '(✓) ' : ''}{item.title}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4">
            <Button variant="outline" size="sm" onClick={handleClose}>
              Close
            </Button>
          </div>
        </>
      ) : null}
    </SidePopup>
  );
};

TaskDetailsPopup.displayName = 'TaskDetailsPopup';
