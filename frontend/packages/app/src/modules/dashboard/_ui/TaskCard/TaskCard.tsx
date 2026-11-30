import { useCallback, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  dragStart,
  dragEnd,
  cancelTask,
  openTaskView,
  openTaskEdit,
} from '@modules/dashboard/_slices';
import { Button } from '@taskwell/ui';
import { StatusBadge } from '@modules/tasks/_ui/StatusBadge';
import type { RootState } from '@store/store';
import type { TaskListDTO } from '@modules/dashboard/_types';
import type { TaskDTO } from '@modules/tasks/_types';

export interface TaskCardProps {
  task: TaskListDTO;
  /** Status of the column the card currently lives in. */
  columnStatus: 'TODO' | 'IN_PROGRESS' | 'DONE';
  /** Opened when the user clicks "View" in the card's hover popover. */
  onViewTask?(taskId: number): void;
  /** Opened when the user clicks "Edit" in the card's hover popover. */
  onEditTask?(taskId: number): void;
}

export const TaskCard = ({
  task,
  columnStatus,
  onViewTask,
  onEditTask,
}: TaskCardProps) => {
  const dispatch = useDispatch();
  const cardRef = useRef<HTMLDivElement>(null);
  // Hover popover state: whether it is open and where to anchor it (fixed
  // positioned so it is never clipped by the column's scroll container).
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [anchor, setAnchor] = useState<React.CSSProperties | undefined>(undefined);

  // Derived from Redux so the dragged visual feedback can never desync from
  // the global `draggingTaskId` tracked by the drag slice.
  const isDragging = useSelector(
    (state: RootState) =>
      state['@dashboard/columns'].drag.draggingTaskId === task.id,
  );
  const cancelLoading = useSelector(
    (state: RootState) =>
      state['@dashboard/columns'].cancel.cancelLoading,
  );
  const cancelTaskId = useSelector(
    (state: RootState) =>
      state['@dashboard/columns'].cancel.cancelTaskId,
  );
  const isCancelling = cancelLoading && cancelTaskId === task.id;

  // Full task details (description, checklist items) for this card, loaded
  // on demand via the dashboard `viewTask` slice state. Only the card whose
  // id matches `viewTask.taskId` renders that data.
  const viewTask = useSelector(
    (state: RootState) => state['@dashboard/columns'].viewTask,
  );
  const taskData: TaskDTO | null =
    viewTask.taskId === task.id ? viewTask.task : null;
  const isLoading = viewTask.taskId === task.id && viewTask.loading;
  const viewError = viewTask.taskId === task.id ? viewTask.error : null;

  const handleDragStart = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.dataTransfer.setData('text/plain', String(task.id));
      e.dataTransfer.effectAllowed = 'move';
      dispatch(dragStart({ taskId: task.id, sourceStatus: columnStatus }));
    },
    [dispatch, task.id, columnStatus],
  );

  const handleDragEnd = useCallback(() => {
    dispatch(dragEnd());
  }, [dispatch]);

  const handleCancelClick = useCallback(() => {
    const confirmed = window.confirm(
      `Cancel task “${task.name}"? This removes it from the board.`,
    );
    if (!confirmed) {
      return;
    }
    dispatch(cancelTask({ taskId: task.id, status: columnStatus, task }));
  }, [dispatch, task.id, task.name, columnStatus, task]);

  const handleMouseEnter = useCallback(() => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (rect) {
      const viewportWidth =
        typeof window !== 'undefined' ? window.innerWidth : 0;
      const viewportHeight =
        typeof window !== 'undefined' ? window.innerHeight : 0;
      const popoverWidth = 260;
      const estimatedPopoverHeight = 320;
      const left = Math.min(
        Math.max(rect.left, 8),
        Math.max(0, viewportWidth - popoverWidth - 8),
      );
      const top = rect.bottom + 10;
      if (top + estimatedPopoverHeight <= viewportHeight) {
        setAnchor({ left, top });
      } else {
        setAnchor({ left, bottom: viewportHeight - rect.top + 10 });
      }
    }
    setPopoverOpen(true);
    // Fetch the full task (with checklist items) on demand, once per task.
    if (!taskData && !isLoading) {
      dispatch(openTaskView(task.id));
    }
  }, [dispatch, task.id, taskData, isLoading]);

  const handleMouseLeave = useCallback(() => {
    setPopoverOpen(false);
    setAnchor(undefined);
  }, []);

  const handleView = useCallback(() => {
    setPopoverOpen(false);
    setAnchor(undefined);
    dispatch(openTaskView(task.id));
    onViewTask?.(task.id);
  }, [dispatch, task.id, onViewTask]);

  const handleEdit = useCallback(() => {
    setPopoverOpen(false);
    setAnchor(undefined);
    dispatch(openTaskEdit(task.id));
    onEditTask?.(task.id);
  }, [dispatch, task.id, onEditTask]);

  return (
    <div
      ref={cardRef}
      data-testid={`task-card-${task.id}`}
      draggable={true}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      aria-grabbed={isDragging}
      aria-label={`Drag ${task.name} between columns`}
      className={`
        flex items-center gap-2 min-w-0
        px-3 py-2
        border border-[var(--ts-color-border)]
        rounded-md
        bg-[var(--ts-color-surface)]
        text-[var(--ts-color-text)]
        text-sm
        cursor-grab active:cursor-grabbing
        select-none
        transition-all duration-200 ease-out
        ${isDragging ? 'opacity-50 scale-95' : ''}
      `}
    >
      <span className="truncate">{task.name}</span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleCancelClick();
        }}
        disabled={isCancelling}
        aria-label={`Cancel ${task.name}`}
        data-testid={`task-card-cancel-${task.id}`}
        className={`
          flex-shrink-0
          p-1
          leading-none
          text-xs
          text-[var(--ts-color-danger)]
          hover:bg-[var(--ts-color-danger)]/10
          rounded
          transition-colors
          disabled:opacity-50 disabled:cursor-not-allowed
          ${isCancelling ? 'animate-pulse' : ''}
        `}
      >
        {isCancelling ? '…' : '×'}
      </button>

      {/* Hover popover with full task details. Anchored fixed next to the
          card so it is never clipped by the column's overflow container. */}
      {popoverOpen && (
        <div
          data-testid={`task-popover-${task.id}`}
          className={`
            fixed z-50
            flex flex-col gap-1
            rounded-md
            border border-[var(--ts-color-border)]
            bg-[var(--ts-color-surface)]
            text-[var(--ts-color-text)]
            shadow-lg
            p-3
            text-sm
            w-[260px]
          `}
          style={anchor}
        >
          {taskData ? (
            <>
              <div className="flex justify-between items-start gap-2">
                <h3 className="text-sm font-semibold text-[var(--ts-color-text)] break-words leading-snug">
                  {taskData.name}
                </h3>
                <StatusBadge status={taskData.status} />
              </div>
              {taskData.description ? (
                <p className="mt-1 text-sm text-[var(--ts-color-text-muted)] leading-relaxed break-words">
                  {taskData.description}
                </p>
              ) : null}
              <div className="mt-2">
                <h4 className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--ts-color-text-muted)]">
                  Checklist items
                </h4>
                {taskData.checklistItems.length > 0 ? (
                  <ul className="list-disc list-inside space-y-1 break-words">
                    {taskData.checklistItems.map((item) => (
                      <li key={item.id} className="text-sm text-[var(--ts-color-text)]">
                        {item.isCompleted ? '(✓) ' : ''}{item.title}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[var(--ts-color-text-muted)]">
                    No checklist items.
                  </p>
                )}
              </div>
              <div className="mt-3 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleView}
                  data-testid={`task-card-view-${task.id}`}
                >
                  View
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleEdit}
                  data-testid={`task-card-edit-${task.id}`}
                >
                  Edit
                </Button>
              </div>
            </>
          ) : (
            <p className="text-xs text-[var(--ts-color-text-muted)]">
              {viewError ? viewError : 'Loading task details…'}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

TaskCard.displayName = 'TaskCard';
