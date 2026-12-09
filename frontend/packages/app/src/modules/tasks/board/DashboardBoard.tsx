import { Header } from '@taskwell/ui';
import { DASHBOARD_COLUMNS } from '@modules/tasks/board/_consts';
import { Column } from '@modules/tasks/board/_ui/Column';

export const DashboardBoard = () => {
  return (
    <section
      aria-label="Dashboard"
      data-testid="dashboard-board"
      className="flex flex-col h-full gap-4"
    >
      <Header
        size={2}
        className="text-lg font-semibold text-[var(--ts-color-text)] flex-shrink-0"
      >
        Dashboard
      </Header>
      <div className="flex-1 min-h-0 flex gap-4 min-w-0">
        {DASHBOARD_COLUMNS.map((column) => (
          <Column
            key={column.status}
            column={column}
          />
        ))}
      </div>
    </section>
  );
};

DashboardBoard.displayName = 'DashboardBoard';
