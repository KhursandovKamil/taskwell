import { useState, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Button, Dropdown, Icon, Modal, Tooltip } from '@taskwell/ui';
import { authSlice } from '@modules/auth/_slices';
import type { Role } from '@modules/auth/_types';
import { useLogout } from '@modules/auth/_hooks/useLogout';

interface NavMenuItem {
  value: string;
  label?: string;
  path?: string;
  action?: string;
  isSeparator?: boolean;
}

const buildItems = (role: Role | null = 'USER') => [
  {
    value: 'home',
    label: 'Home',
    path: '/',
  },
  {
    value: 'manage-tasks',
    label: 'Manage tasks',
    path: '/tasks',
  },
  {
    value: 'notifications',
    label: 'Notifications',
    path: '/notifications',
  },
  ...(role === 'OWNER' || role === 'ADMIN'
    ? [
        {
          value: 'settings',
          label: 'Settings',
        },
        {
          value: 'profile',
          label: 'Profile',
        },
      ]
    : []),
  {
    value: 'sep1',
    isSeparator: true,
  },
  {
    value: 'logout',
    label: 'Logout',
    action: 'logout',
  },
];

export const NavMenu = () => {
  const navigate = useNavigate();
  const logout = useLogout();
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const role = useSelector(authSlice.selectors.selectRole);

  const items = buildItems(role);

  const handleSelect = useCallback((item: NavMenuItem) => {
    if (item.action === 'logout') {
      setLogoutConfirmOpen(true);
      return;
    }

    if (item.path) {
      navigate(item.path);
    }
  }, []);

  const handleConfirmLogout = useCallback(() => {
    setLogoutConfirmOpen(false);
    logout();
  }, []);

  return (
    <>
      <Dropdown>
        <Dropdown.Toggle
          bsPrefix="nav-menu-toggle"
          aria-label="Open main menu"
          className="rounded-md p-2 text-[var(--ts-color-text-muted)] hover:text-[var(--ts-color-text)] hover:bg-[var(--ts-color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--ts-color-border)]"
        >
          <Icon
            name="list"
            size={20}
            title="Menu"
          />
        </Dropdown.Toggle>

        <Dropdown.Menu>
          {items.map((item) => {
            if (item.isSeparator) {
              return <Dropdown.Divider />;
            }

            if (item.path || item.action) {
              return (
                <Dropdown.Item onClick={() => handleSelect(item)}>
                  {item.label}
                </Dropdown.Item>
              );
            }

            return (
              <Tooltip
                key={item.label}
                content="TODO"
              >
                <Dropdown.Item
                  as="span"
                  role="presentation"
                  className="!italic !text-[var(--ts-color-text-muted)] opacity-60 cursor-default"
                >
                  {item.label}
                </Dropdown.Item>
              </Tooltip>
            );
          })}
        </Dropdown.Menu>
      </Dropdown>

      {logoutConfirmOpen && (
        <Modal
          show={logoutConfirmOpen}
          onHide={() => setLogoutConfirmOpen(false)}
        >
          <Modal.Header closeButton>
            <Modal.Title>Logout</Modal.Title>
          </Modal.Header>
          <Modal.Body>Are you sure you want to leave?</Modal.Body>
          <Modal.Footer>
            <Button
              variant="outline"
              onClick={() => setLogoutConfirmOpen(false)}
            >
              No
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirmLogout}
            >
              Yes
            </Button>
          </Modal.Footer>
        </Modal>
      )}
    </>
  );
};

NavMenu.displayName = 'NavMenu';
