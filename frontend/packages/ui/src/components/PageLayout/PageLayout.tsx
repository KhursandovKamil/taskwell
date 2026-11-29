export interface PageLayoutProps {
  header?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Molecule: full-height page shell with an optional header slot and scrollable main area.
 */
export const PageLayout = ({ header, children }: PageLayoutProps) => (
  <div className="flex flex-col h-screen bg-white text-gray-900">
    {header ? (
      <header className="flex items-center justify-between gap-2 px-4 py-3 border-b border-gray-200 flex-shrink-0">
        {header}
      </header>
    ) : null}
    <main className="flex-1 overflow-y-auto p-4">{children}</main>
  </div>
);
PageLayout.displayName = 'PageLayout';
