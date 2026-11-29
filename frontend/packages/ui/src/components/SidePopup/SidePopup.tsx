import { useEffect, useState } from 'react';

export interface SidePopupProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export const SidePopup = ({ open, onClose, title, children }: SidePopupProps) => {
  const [started, setStarted] = useState(false);

  useEffect(() => {
    setStarted(true);
  }, []);

  if (!open) return null;

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ease-out ${started ? '' : 'opacity-0'}`}
        onClick={onClose}
      />
      <div
        className={`fixed inset-y-0 right-0 z-50 w-[500px] bg-[var(--ts-color-surface)] shadow-2xl flex flex-col transition-transform duration-300 ease-out ${started ? '' : '-translate-x-full'} text-[var(--ts-color-text)]`}
      >
        <div className="flex-shrink-0 p-4 border-b border-[var(--ts-color-border)] flex items-center justify-between">
          {title ? <span className="text-lg font-semibold text-[var(--ts-color-text)]">{title}</span> : null}
          <button type="button" className="text-[var(--ts-color-text-muted)] hover:text-[var(--ts-color-text)]" onClick={onClose}>
            <span className="sr-only">Close</span>
            <span aria-hidden="true">&times;</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </>
  );
};
SidePopup.displayName = 'SidePopup';
