export const DashboardBoard = () => {
  return (
    <section aria-label="Dashboard" data-testid="dashboard-board">
      <h2 className="text-lg font-semibold text-[var(--ts-color-text)]">
        Dashboard
      </h2>
      <p className="text-sm text-[var(--ts-color-text-muted)] mt-1">
        Placeholder — kanban board (TODO · IN PROGRESS · DONE) implemented in the
        next iteration.
      </p>
    </section>
  );
};

DashboardBoard.displayName = 'DashboardBoard';
