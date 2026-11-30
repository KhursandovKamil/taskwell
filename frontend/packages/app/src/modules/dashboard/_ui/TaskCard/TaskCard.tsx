import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { dragStart, dragEnd } from '@modules/dashboard/_slices';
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
    </div>
  );
};

TaskCard.displayName = 'TaskCard';
