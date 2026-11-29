import { useEffect } from 'react';

export interface MenuItem {
  text: string;
  onClick?: () => void;
  disabled?: boolean;
  divider?: boolean;
}

export interface ContextMenuProps {
  items: MenuItem[];
  isOpen: boolean;
  onClose: () => void;
  x: number;
  y: number;
}

/**
 * Molecule: right-click context menu positioned absolutely under the cursor.
 * Styled with Bootstrap's dropdown-menu classes.
 *
 * Closes when the user clicks outside the menu or presses Escape.
 */
export const ContextMenu = ({ items, isOpen, onClose, x, y }: ContextMenuProps) => {
  // Close on Escape key.
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed z-[1060] border border-gray-200 bg-white shadow-lg rounded-lg py-1 text-sm w-64"
      style={{ left: x, top: y }}
      role="menu"
      onClick={onClose}
    >
      <div
        className="dropdown-menu show"
        style={{ minWidth: '220px', position: 'static' as const }}
        onClick={(event) => event.stopPropagation()}
      >
        {items.map((item, index) => {
          if (item.divider) {
            return <div key={index} className="dropdown-divider" role="separator" />;
          }
          return (
            <button
              key={index}
              type="button"
              role="menuitem"
              className={`dropdown-item${item.disabled ? ' disabled text-gray-400' : ''}`}
              disabled={item.disabled}
              onClick={() => {
                item.onClick?.();
                onClose();
              }}
            >
              {item.text}
            </button>
          );
        })}
      </div>
    </div>
  );
};
ContextMenu.displayName = 'ContextMenu';
