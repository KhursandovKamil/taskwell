import { useEffect } from 'react';
import { Icon } from '../Icon/Icon';

export interface MenuItem {
  text: string;
  icon?: string;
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

export const ContextMenu = ({
  items,
  isOpen,
  onClose,
  x,
  y,
}: ContextMenuProps) => {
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
      className="fixed z-[1060] border border-[var(--ts-color-border)] bg-[var(--ts-color-surface)] shadow-lg rounded-lg py-1 text-sm w-64 text-[var(--ts-color-text)]"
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
            return (
              <div
                key={index}
                className="dropdown-divider"
                role="separator"
              />
            );
          }
          return (
            <button
              key={index}
              type="button"
              role="menuitem"
              className={`dropdown-item${item.disabled ? ' disabled text-[var(--ts-color-text-muted)]' : ''}`}
              disabled={item.disabled}
              onClick={() => {
                item.onClick?.();
                onClose();
              }}
            >
              {item.icon && (
                <Icon
                  name={item.icon}
                  size={13}
                  className="mr-1"
                  aria-hidden="true"
                />
              )}
              {item.text}
            </button>
          );
        })}
      </div>
    </div>
  );
};

ContextMenu.displayName = 'ContextMenu';
