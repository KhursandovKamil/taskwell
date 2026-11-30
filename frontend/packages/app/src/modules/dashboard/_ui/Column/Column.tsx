import type { DashboardColumn } from '@modules/dashboard/_consts';

export interface ColumnProps {
  column: DashboardColumn;
}

export const Column = ({ column }: ColumnProps) => {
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
      />
    </div>
  );
};

Column.displayName = 'Column';
