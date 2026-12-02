export interface PageLayoutProps {
  header?: React.ReactNode;
  children: React.ReactNode;
}

export const PageLayout = ({ header, children }: PageLayoutProps) => (
  <div className="flex flex-col h-screen bg-[var(--ts-color-background)] text-[var(--ts-color-text)]">
    {header ? (
      <header className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[var(--ts-color-border)] flex-shrink-0">
        {header}
      </header>
    ) : null}
    <main className="flex-1 overflow-y-auto p-4">{children}</main>
  </div>
);

PageLayout.displayName = 'PageLayout';
