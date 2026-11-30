import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loadColumnTasks } from '@modules/dashboard/_slices';
import type { RootState } from '@store/store';
import type { DashboardColumn } from '@modules/dashboard/_consts';

export interface ColumnProps {
  column: DashboardColumn;
}

export const Column = ({ column }: ColumnProps) => {
  const dispatch = useDispatch();
  const { items } = useSelector(
    (state: RootState) => state['@dashboard/columns'].columns[column.status],
  );

  // Guard against StrictMode double-invoking the mount effect in dev,
  // which would cause a duplicate fetch (2 requests per column) on reload.
  const prevParamsRef = useRef<{
    status: string;
    page: number;
    size: number;
  } | null>(null);

  useEffect(() => {
    const params = { status: column.status, page: 1, size: 20 };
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
        className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2"
        data-testid={`dashboard-column-body-${column.status}`}
      >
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
      </div>
    </div>
  );
};

Column.displayName = 'Column';
