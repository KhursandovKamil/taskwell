import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button, Header, Icon, Modal } from '@taskwell/ui';
import { tasksDashboardSlice } from '@modules/tasks/board/_slices';
import { StatusBadge } from '@modules/tasks/_ui/StatusBadge';
import type { TaskCardProps } from '../../_types';
import type { TaskDTO } from '@modules/tasks/_types';
import { TaskStatus } from '@modules/tasks/_types';

export const TaskCard = ({
  task,
  columnStatus,
  onViewTask,
  onEditTask,
}: TaskCardProps) => {
  const dispatch = useDispatch();
  const cardRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const [popoverOpen, setPopoverOpen] = useState(false);
  const [anchor, setAnchor] = useState<React.CSSProperties | undefined>(
    undefined,
  );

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

  const draggingTaskId = useSelector(
    tasksDashboardSlice.selectors.draggingTaskId,
  );
  const isDragging = draggingTaskId === task.id;
  const deleteLoading = useSelector(
    tasksDashboardSlice.selectors.deleteLoading,
  );
  const deleteTaskId = useSelector(tasksDashboardSlice.selectors.deleteTaskId);
  const isDeleting = deleteLoading && deleteTaskId === task.id;

  const viewTask = useSelector(tasksDashboardSlice.selectors.viewTask);
  const taskData: TaskDTO | null =
    viewTask.taskId === task.id ? viewTask.task : null;
  const isLoading = viewTask.taskId === task.id && viewTask.loading;
  const viewError = viewTask.taskId === task.id ? viewTask.error : null;

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const handleDragStart = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.dataTransfer.setData('text/plain', String(task.id));
      e.dataTransfer.effectAllowed = 'move';
      dispatch(
        tasksDashboardSlice.actions.dragStart({
          taskId: task.id,
          sourceStatus: columnStatus,
        }),
      );
    },
    [dispatch, task.id, columnStatus],
  );

  const handleDragEnd = useCallback(() => {
    dispatch(tasksDashboardSlice.actions.dragEnd());
  }, [dispatch]);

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

      if (isOpening && !taskData && !isLoading) {
        dispatch(tasksDashboardSlice.actions.openTaskView(task.id));
      }
    },
    [dispatch, columnStatus, popoverOpen, task.id, taskData, isLoading],
  );

  const handleDeleteClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteConfirmOpen(true);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    setDeleteConfirmOpen(false);
    dispatch(
      tasksDashboardSlice.actions.deleteTask({
        taskId: task.id,
        status: columnStatus,
        task,
      }),
    );
  }, [dispatch, task.id, columnStatus, task]);

  const handleClosePopover = useCallback(() => {
    setPopoverOpen(false);
    setAnchor(undefined);
  }, []);

  const handleView = useCallback(() => {
    setPopoverOpen(false);
    setAnchor(undefined);
    dispatch(tasksDashboardSlice.actions.openTaskView(task.id));
    onViewTask?.(task.id);
  }, [dispatch, task.id, onViewTask]);

  const handleEdit = useCallback(() => {
    setPopoverOpen(false);
    setAnchor(undefined);
    dispatch(tasksDashboardSlice.actions.openTaskEdit(task.id));
    onEditTask?.(task.id);
  }, [dispatch, task.id, onEditTask]);

  return (
    <>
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
        flex
        items-center
        gap-2
        min-w-0
        px-3
        py-2
        border
        border-[var(--ts-color-border)]
        rounded-md
        bg-[var(--ts-color-surface)]
        text-[var(--ts-color-text)]
        text-sm
        cursor-grab
        active:cursor-grabbing
        select-none
        transition-all
        duration-200
        ease-out
        ${isDragging ? 'opacity-50 scale-95' : ''}
      `}
      >
        <span className="truncate">{task.name}</span>
        <Button
          variant="outline"
          size="sm"
          onClick={handleDeleteClick}
          disabled={deleteLoading}
          aria-label={`Delete ${task.name}`}
          data-testid={`task-card-delete-${task.id}`}
          className={`flex-shrink-0 !text-[var(--ts-color-danger)] !border-[var(--ts-color-danger)] hover:!bg-[var(--ts-color-danger)]/10 hover:!text-[var(--ts-color-danger)] ${isDeleting ? 'animate-pulse' : ''}`}
        >
          <Icon
            name="trash"
            size={13}
          />
        </Button>
        <div
          ref={popoverRef}
          data-testid={`task-popover-${task.id}`}
          onClick={(e) => {
            e.stopPropagation();
          }}
          className={`
          fixed
          z-50
          flex
          flex-col
          gap-1
          rounded-md
          border
          border-[var(--ts-color-border)]
          bg-[var(--ts-color-surface)]
          text-[var(--ts-color-text)]
          shadow-lg
          p-3
          text-sm
          w-[260px]
          transition-all
          duration-200
          ease-out
          ${popoverOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}
        `}
          style={anchor}
        >
          {taskData ? (
            <>
              <div className="flex items-start gap-2">
                <Header
                  size={3}
                  className="flex-1 min-w-0 text-sm font-semibold text-[var(--ts-color-text)] break-words leading-snug"
                >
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
                <Header
                  size={4}
                  className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--ts-color-text-muted)]"
                >
                  Checklist items
                </Header>
                {taskData.checklistItems.length > 0 ? (
                  <ul className="list-disc list-inside space-y-1 break-words">
                    {taskData.checklistItems.map((item) => (
                      <li
                        key={item.id}
                        className="text-sm text-[var(--ts-color-text)]"
                      >
                        {item.isCompleted ? '(✓) ' : ''}
                        {item.title}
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
      </div>
      {deleteConfirmOpen && (
        <Modal
          show={deleteConfirmOpen}
          onHide={() => setDeleteConfirmOpen(false)}
        >
          <Modal.Header closeButton>
            <Modal.Title>Delete task</Modal.Title>
          </Modal.Header>
          <Modal.Body>Are you sure you want to delete this task?</Modal.Body>
          <Modal.Footer>
            <Button
              variant="outline"
              onClick={() => setDeleteConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="outline"
              className="!text-[var(--ts-color-danger)] !border-[var(--ts-color-danger)] hover:!bg-[var(--ts-color-danger)]/10 hover:!text-[var(--ts-color-danger)]"
              onClick={handleConfirmDelete}
            >
              Delete
            </Button>
          </Modal.Footer>
        </Modal>
      )}
    </>
  );
};

TaskCard.displayName = 'TaskCard';
