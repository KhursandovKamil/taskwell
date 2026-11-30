import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  loadColumnTasks,
  loadColumnTasksNext,
} from '@modules/dashboard/_slices';
import type { RootState } from '@store/store';
import { PAGE_SIZE, type DashboardColumn } from '@modules/dashboard/_consts';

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
    const params = { status: column.status, page: 1, size: PAGE_SIZE };
    if (
      prevParamsRef.current &&
      prevParamsRef.current.status === params.status &&
      prevParamsRef.current.page === params.page &&
      prevParamsRef.current.size === params.size
    ) {
      return;
    }
    prevParamsRef.current = params;
    dispatch(loadColumnTasks(params));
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
          size: PAGE_SIZE,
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
        dispatch(loadColumnTasksNext(nextParams));
      },
      { root, rootMargin: '0px', threshold: 1.0 },
    );

    observerRef.current.observe(element);

    return () => {
      observerRef.current?.disconnect();
      observerRef.current = null;
    };
  }, [dispatch, column.status, page, loadingMore, hasMore]);

  return (
    <div
      className="flex flex-col flex-1 min-w-[240px] border border-[var(--ts-color-border)] rounded-lg bg-[var(--ts-color-surface)] text-[var(--ts-color-text)]"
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
      >
        {error ? (
          <div className="text-xs text-[var(--ts-color-error)]">{error}</div>
        ) : loading && items.length === 0 ? (
          <div className="text-xs text-[var(--ts-color-text-muted)]">
            Loading…
          </div>
        ) : (
          <>
            {items.map((task) => (
              <div
                key={task.id}
                data-testid={`dashboard-task-${task.id}`}
                className="text-sm truncate"
                title={task.name}
              >
                {task.name}
              </div>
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
  );
};

Column.displayName = 'Column';
