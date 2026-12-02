import { useEffect, useState } from 'react';

export type SidePopupAnimation = 'slide-right' | 'fade';

export interface SidePopupProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  animation?: SidePopupAnimation;
}

const animationExitClass = {
  'slide-right': '-translate-x-full',
  fade: 'opacity-0 scale-95',
} as const satisfies Record<SidePopupAnimation, string>;

export const SidePopup = ({
  open,
  onClose,
  title,
  children,
  animation = 'slide-right',
}: SidePopupProps) => {
  const [started, setStarted] = useState(false);

  useEffect(() => {
    setStarted(true);
  }, []);

  if (!open) return null;

  const panelTransition =
    animation === 'slide-right'
      ? 'transition-transform duration-300 ease-out'
      : 'transition-all duration-200 ease-out';

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ease-out ${started ? '' : 'opacity-0'}`}
        onClick={onClose}
      />
      <div
        className={`fixed inset-y-0 right-0 z-50 w-[500px] bg-[var(--ts-color-background)] shadow-2xl flex flex-col ${panelTransition} text-[var(--ts-color-text)] ${started ? '' : animationExitClass[animation]}`}
      >
        <div className="flex-shrink-0 p-4 border-b border-[var(--ts-color-border)] flex items-center justify-between">
          {title ? (
            <span className="text-lg font-semibold text-[var(--ts-color-text)]">
              {title}
            </span>
          ) : null}
          <button
            type="button"
            className="text-[var(--ts-color-text-muted)] hover:text-[var(--ts-color-text)]"
            onClick={onClose}
          >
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
