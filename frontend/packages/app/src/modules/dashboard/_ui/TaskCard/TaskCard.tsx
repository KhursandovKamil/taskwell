import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  dragStart,
  dragEnd,
  cancelTask,
} from '@modules/dashboard/_slices';
import type { RootState } from '@store/store';
import type { TaskListDTO } from '@modules/dashboard/_types';

export interface TaskCardProps {
  task: TaskListDTO;
  /** Status of the column the card currently lives in. */
  columnStatus: 'TODO' | 'IN_PROGRESS' | 'DONE';
}

export const TaskCard = ({ task, columnStatus }: TaskCardProps) => {
  const dispatch = useDispatch();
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

  return (
    <div
      data-testid={`task-card-${task.id}`}
      draggable={true}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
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
    </div>
  );
};

TaskCard.displayName = 'TaskCard';
