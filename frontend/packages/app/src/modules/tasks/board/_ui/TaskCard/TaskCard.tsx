import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button, Header, Modal } from '@taskwell/ui';
import { dashboardSlice } from '@modules/tasks/board/_slices';
import { StatusBadge } from '@modules/tasks/_ui/StatusBadge';
import type { RootState } from '@store/store';
import type { TaskListDTO } from '@modules/tasks/board/_types';
import { TaskStatus } from '@modules/tasks/_types';
import type { TaskDTO } from '@modules/tasks/_types';

export interface TaskCardProps {
  task: TaskListDTO;
  /** Status of the column the card currently lives in. */
  columnStatus: TaskStatus;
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
  const popoverRef = useRef<HTMLDivElement>(null);
  // Popover state: whether it is open and where to anchor it (fixed
  // positioned so it is never clipped by the column's scroll container).
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [anchor, setAnchor] = useState<React.CSSProperties | undefined>(undefined);

  // Close the popover when clicking outside of it. Clicks inside the popover
  // must not toggle the card, so the popover div stops propagation — see its
  // onClick handler.
  useEffect(() => {
    if (!popoverOpen) {
      return;
    }
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        popoverRef.current != null &&
        !popoverRef.current.contains(target)
      ) {
        setPopoverOpen(false);
        setAnchor(undefined);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [popoverOpen]);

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

  // Delete confirmation state (local to this card).
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const handleDragStart = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.dataTransfer.setData('text/plain', String(task.id));
      e.dataTransfer.effectAllowed = 'move';
      dispatch(dashboardSlice.actions.dragStart({ taskId: task.id, sourceStatus: columnStatus }));
    },
    [dispatch, task.id, columnStatus],
  );

  const handleDragEnd = useCallback(() => {
    dispatch(dashboardSlice.actions.dragEnd());
  }, [dispatch]);

  /** Toggle the hover popover on click and compute its anchor position. */
  const handleCardClick = useCallback(
    (e: React.MouseEvent) => {
      const rect = cardRef.current?.getBoundingClientRect();
      if (!rect) return;

      const viewportWidth =
        typeof window !== 'undefined' ? window.innerWidth : 0;
      const viewportHeight =
        typeof window !== 'undefined' ? window.innerHeight : 0;
      const popoverWidth = 260;
      const estimatedPopoverHeight = 320;

      // Position on the right side of the card, vertically centred.
      // For the DONE column, position on the left to avoid going off-screen.
      const isDone = columnStatus === TaskStatus.DONE;
      let left: number;
      let top: number;

      if (isDone) {
        left = Math.max(8, rect.left - popoverWidth - 8);
      } else {
        left = Math.min(
          Math.max(rect.right + 8, 8),
          Math.max(0, viewportWidth - popoverWidth - 8),
        );
      }
      top = Math.min(
        Math.max(rect.top + (rect.height - estimatedPopoverHeight) / 2, 8),
        Math.max(0, viewportHeight - estimatedPopoverHeight - 8),
      );

      const isOpening = !popoverOpen;
      setAnchor({ left, top });
      setPopoverOpen((prev) => !prev);
      // Load the task details on demand when the popover opens, so clicking
      // the card triggers the backend request instead of showing a permanent
      // "Loading task details…" state with no request sent.
      if (isOpening && !taskData && !isLoading) {
        dispatch(dashboardSlice.actions.openTaskView(task.id));
      }
    },
    [dispatch, columnStatus, popoverOpen, task.id, taskData, isLoading],
  );

  const handleDeleteClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setDeleteConfirmOpen(true);
    },
    [],
  );

  const handleConfirmDelete = useCallback(() => {
    setDeleteConfirmOpen(false);
    dispatch(dashboardSlice.actions.cancelTask({ taskId: task.id, status: columnStatus, task }));
  }, [dispatch, task.id, columnStatus, task]);

  const handleClosePopover = useCallback(() => {
    setPopoverOpen(false);
    setAnchor(undefined);
  }, []);

  const handleView = useCallback(() => {
    setPopoverOpen(false);
    setAnchor(undefined);
    dispatch(dashboardSlice.actions.openTaskView(task.id));
    onViewTask?.(task.id);
  }, [dispatch, task.id, onViewTask]);

  const handleEdit = useCallback(() => {
    setPopoverOpen(false);
    setAnchor(undefined);
    dispatch(dashboardSlice.actions.openTaskEdit(task.id));
    onEditTask?.(task.id);
  }, [dispatch, task.id, onEditTask]);

  return (
    <div
      ref={cardRef}
      data-testid={`task-card-${task.id}`}
      draggable={true}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={handleCardClick}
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
        onClick={handleDeleteClick}
        disabled={isCancelling}
        aria-label={`Delete ${task.name}`}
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
          card so it is never clipped by the column's overflow container.
          Shown on click only; positioned on the right (middle of card),
          or on the left for the DONE column. */}
      <div
        ref={popoverRef}
        data-testid={`task-popover-${task.id}`}
        onClick={(e) => {
          // Keep clicks inside the popover (title, description, checklist)
          // from bubbling up to the card's toggle handler, which would
          // otherwise close the popover.
          e.stopPropagation();
        }}
        className={`
          fixed z-50 flex flex-col gap-1
          rounded-md
          border border-[var(--ts-color-border)]
          bg-[var(--ts-color-surface)]
          text-[var(--ts-color-text)]
          shadow-lg
          p-3
          text-sm
          w-[260px]
          transition-all duration-200 ease-out
          ${popoverOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}
        `}
        style={anchor}
      >
        {taskData ? (
          <>
            <div className="flex items-start gap-2">
              <Header size={3} className="flex-1 min-w-0 text-sm font-semibold text-[var(--ts-color-text)] break-words leading-snug">
                {taskData.name}
              </Header>
              <StatusBadge status={taskData.status} />
              <button
                type="button"
                onClick={handleClosePopover}
                aria-label="Close task details"
                data-testid={`task-card-close-${task.id}`}
                className="flex-shrink-0 p-1 leading-none text-[var(--ts-color-text-muted)] hover:text-[var(--ts-color-danger)] rounded hover:bg-[var(--ts-color-danger)]/10 transition-colors"
              >
                ×
              </button>
            </div>
            {taskData.description ? (
              <p className="mt-1 text-sm text-[var(--ts-color-text-muted)] leading-relaxed break-words">
                {taskData.description}
              </p>
            ) : null}
            <div className="mt-2">
              <Header size={4} className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--ts-color-text-muted)]">
                Checklist items
              </Header>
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
                onClick={(e) => {
                  e.stopPropagation();
                  handleView();
                }}
                data-testid={`task-card-view-${task.id}`}
              >
                View
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleEdit();
                }}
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

      {deleteConfirmOpen && (
        <Modal show={deleteConfirmOpen} onHide={() => setDeleteConfirmOpen(false)}>
          <Modal.Header closeButton>
            <Modal.Title>Delete task</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            Are you sure you want to delete this task?
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="outline"
              onClick={() => setDeleteConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirmDelete}
            >
              Delete
            </Button>
          </Modal.Footer>
        </Modal>
      )}
    </div>
  );
};

TaskCard.displayName = 'TaskCard';
