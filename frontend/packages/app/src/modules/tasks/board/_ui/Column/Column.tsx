import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { dashboardSlice } from '@modules/tasks/board/_slices';
import { TaskPopup } from '@modules/tasks/details';
import type { RootState } from '@store/store';
import { DEFAULT_PAGE_SIZE } from '@consts/pagination';
import type { DashboardColumn } from '@modules/tasks/board/_consts';
import { TaskCard } from '@modules/tasks/board/_ui/TaskCard';

export interface ColumnProps {
  column: DashboardColumn;
}

export const Column = ({ column }: ColumnProps) => {
  const dispatch = useDispatch();
  const { items, page, loadingMore, hasMore, loading, error } = useSelector(
    (state: RootState) => {
      const columnState =
        state['@dashboard/columns'].columns[column.status];
      return {
        items: columnState.items,
        page: columnState.page,
        loadingMore: columnState.loadingMore,
        hasMore: columnState.hasMore,
        loading: columnState.loading,
        error: columnState.error,
      };
    },
  );

  const { drag, move, cancel } = useSelector(
    (state: RootState) => state['@dashboard/columns'],
  );
  const { draggingTaskId, dragSourceStatus, dragTargetStatus } = drag;

  const viewTask = useSelector(
    (state: RootState) => state['@dashboard/columns'].viewTask,
  );
  const editTask = useSelector(
    (state: RootState) => state['@dashboard/columns'].editTask,
  );

  // Local open state for the view/edit side popups. Kept local (rather than
  // derived from `viewTask.taskId`) so that hovering a card never opens the
  // side popup — only clicking View/Edit in the hover popover does.
  const [viewOpen, setViewOpen] = useState(false);
  const [viewPopupTaskId, setViewPopupTaskId] = useState<number | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editPopupTaskId, setEditPopupTaskId] = useState<number | null>(null);

  const handleViewTask = useCallback((taskId: number) => {
    setViewPopupTaskId(taskId);
    setViewOpen(true);
  }, []);

  const handleEditTask = useCallback((taskId: number) => {
    setEditPopupTaskId(taskId);
    setEditOpen(true);
  }, []);

  // Popups render the task held in the dashboard detail state, but only
  // while it matches the task they were opened for: hovering another card
  // must not clobber an open popup's data.
  const viewPopupMatch =
    viewPopupTaskId !== null && viewTask.taskId === viewPopupTaskId;
  const editPopupMatch =
    editPopupTaskId !== null && editTask.taskId === editPopupTaskId;

  const viewPopupTask = viewPopupMatch ? viewTask.task ?? null : null;
  const viewPopupLoading = viewPopupMatch ? viewTask.loading : false;
  const viewPopupError = viewPopupMatch ? viewTask.error : null;
  const editPopupTask = editPopupMatch ? editTask.task ?? null : null;

  const handleRefetchColumn = useCallback(() => {
    dispatch(
      dashboardSlice.actions.loadColumnTasks({
        status: column.status,
        page: 1,
        size: DEFAULT_PAGE_SIZE,
      }),
    );
  }, [dispatch, column.status]);

  // A column is a valid drop target only while a task is being dragged from a
  // different column (story #12) and no move is already in flight.
  const isValidTarget =
    draggingTaskId != null &&
    dragSourceStatus != null &&
    dragSourceStatus !== column.status;
  const canDrop = isValidTarget && !move.moving;

  const isDragOver = dragTargetStatus === column.status;

  const columnError =
    error ||
    (move.targetStatus === column.status ? move.error : null) ||
    (cancel.targetStatus === column.status ? cancel.error : null);

  // Guard against StrictMode double-invoking the mount effect in dev,
  // which would cause a duplicate fetch (2 requests per column) on reload.
  const prevParamsRef = useRef<{
    status: string;
    page: number;
    size: number;
  } | null>(null);

  // Same guard for load-more requests, keyed by the next page to fetch.
  const prevNextParamsRef = useRef<{
    status: string;
    page: number;
    size: number;
  } | null>(null);

  const columnBodyRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    const params = { status: column.status, page: 1, size: DEFAULT_PAGE_SIZE };
    if (
      prevParamsRef.current &&
      prevParamsRef.current.status === params.status &&
      prevParamsRef.current.page === params.page &&
      prevParamsRef.current.size === params.size
    ) {
      return;
    }
    prevParamsRef.current = params;
    dispatch(dashboardSlice.actions.loadColumnTasks(params));
  }, [dispatch, column.status]);

  useEffect(() => {
    const root = columnBodyRef.current;
    const element = sentinelRef.current;
    if (!root || !element || !hasMore) {
      observerRef.current?.disconnect();
      observerRef.current = null;
      return;
    }

    observerRef.current = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (!entry.isIntersecting || loadingMore) {
          return;
        }

        const nextParams = {
          status: column.status,
          page: page + 1,
          size: DEFAULT_PAGE_SIZE,
        };

        // Guard against StrictMode/re-entry dispatching the same page twice.
        if (
          prevNextParamsRef.current &&
          prevNextParamsRef.current.status === nextParams.status &&
          prevNextParamsRef.current.page === nextParams.page &&
          prevNextParamsRef.current.size === nextParams.size
        ) {
          return;
        }
        prevNextParamsRef.current = nextParams;
        dispatch(dashboardSlice.actions.loadColumnTasksNext(nextParams));
      },
      { root, rootMargin: '0px', threshold: 1.0 },
    );

    observerRef.current.observe(element);

    return () => {
      observerRef.current?.disconnect();
      observerRef.current = null;
    };
  }, [dispatch, column.status, page, loadingMore, hasMore]);

  // Reset drag-over state when a drag ends (cancelled via Escape or dropped
  // outside any column body). In those cases the column body's own drag-end
  // handlers never fire, leaving the target highlighted.
  useEffect(() => {
    if (draggingTaskId === null) {
      dispatch(dashboardSlice.actions.setDragTargetStatus(null));
    }
  }, [dispatch, draggingTaskId]);

  const handleDragEnter = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (!canDrop) {
        return;
      }
      dispatch(dashboardSlice.actions.setDragTargetStatus(column.status));
    },
    [dispatch, column.status, canDrop],
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (canDrop) {
        e.dataTransfer.dropEffect = 'move';
      }
    },
    [canDrop],
  );

  const handleDragLeave = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      // `DragEvent.relatedTarget` is browser-dependent and often null, so rely
      // on `e.target` containment instead. Only clear the target when the drag
      // has actually left the column body.
      if (!canDrop) {
        return;
      }
      const target = e.target as Node | null;
      const stillInside =
        columnBodyRef.current != null &&
        columnBodyRef.current.contains(target);
      if (!stillInside) {
        dispatch(dashboardSlice.actions.setDragTargetStatus(null));
      }
    },
    [dispatch, canDrop],
  );

  const handleDragEnd = useCallback(() => {
    dispatch(dashboardSlice.actions.setDragTargetStatus(null));
  }, [dispatch]);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      dispatch(dashboardSlice.actions.setDragTargetStatus(null));
      if (!canDrop) {
        return;
      }
      const taskId = Number(e.dataTransfer.getData('text/plain'));
      if (!taskId || !dragSourceStatus) {
        return;
      }
      dispatch(
        dashboardSlice.actions.moveTask({
          taskId,
          sourceStatus: dragSourceStatus,
          targetStatus: column.status,
        }),
      );
      // Clear the dragging state immediately so the dropped card does not
      // keep the disabled / smaller visual in the target column.
      dispatch(dashboardSlice.actions.dragEnd());
    },
    [dispatch, column.status, canDrop, dragSourceStatus],
  );

  return (
    <>
    <div
      className={`
        flex flex-col flex-1 min-w-[240px] rounded-lg
        bg-[var(--ts-color-surface)] text-[var(--ts-color-text)]
        ${isDragOver
          ? 'border-2 border-[var(--ts-color-primary)] shadow-[0_0_0_2px_var(--ts-color-primary)]'
          : 'border border-[var(--ts-color-border)]'
        }
      `}
      data-testid={`dashboard-column-${column.status}`}
    >
      <header
        className="flex-shrink-0 flex items-center justify-between gap-2 px-3 py-2.5 border-b border-[var(--ts-color-border)] bg-[var(--ts-color-surface)] text-[var(--ts-color-text)]"
      >
        <span className="font-semibold text-sm">{column.label}</span>
      </header>
      <div
        ref={columnBodyRef}
        className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2"
        data-testid={`dashboard-column-body-${column.status}`}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDragEnd={handleDragEnd}
        onDrop={handleDrop}
        aria-dropeffect={isDragOver ? 'move' : undefined}
      >
        {columnError ? (
          <div className="text-xs text-[var(--ts-color-error)]">
            {columnError}
          </div>
        ) : loading && items.length === 0 ? (
          <div className="text-xs text-[var(--ts-color-text-muted)]">
            Loading…
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-1 items-center justify-center text-xs text-[var(--ts-color-text-muted)]">
            No tasks
          </div>
        ) : (
          <>
            {items.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                columnStatus={column.status}
                onViewTask={handleViewTask}
                onEditTask={handleEditTask}
              />
            ))}
            {hasMore && (
              <div
                ref={sentinelRef}
                className="flex h-8 items-center justify-center"
              >
                {loadingMore && (
                  <span className="text-xs text-[var(--ts-color-text-muted)] animate-pulse">
                    Loading more…
                  </span>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>

    <TaskPopup
      open={viewOpen}
      onClose={() => setViewOpen(false)}
      mode="view"
      taskId={viewPopupTaskId}
      task={viewPopupMatch ? viewPopupTask : null}
      loading={viewPopupMatch ? viewPopupLoading : false}
      error={viewPopupMatch ? viewPopupError : null}
      onRefetch={handleRefetchColumn}
    />
    <TaskPopup
      open={editOpen}
      onClose={() => setEditOpen(false)}
      mode="edit"
      task={editPopupMatch ? editPopupTask : null}
      onRefetch={handleRefetchColumn}
    />
  </>
  );
};

Column.displayName = 'Column';
