import { Fragment, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Button, Dropdown, Icon, Modal, Tooltip } from '@taskwell/ui';
import { authSlice } from '@modules/auth/_slices';
import { useLogout } from '@hooks/useLogout';

interface NavMenuItem {
  label: string;
  path?: string;
  action?: 'logout';
}

const USER_ITEMS: NavMenuItem[] = [
  { label: 'Manage tasks', path: '/tasks' },
  { label: 'Notifications', path: '/notifications' },
  { label: 'Profile' },
  { label: 'Logout', action: 'logout' },
];

const ADMIN_ITEMS: NavMenuItem[] = [
  { label: 'Manage tasks', path: '/tasks' },
  { label: 'Notifications', path: '/notifications' },
  { label: 'Settings' },
  { label: 'Profile' },
  { label: 'Logout', action: 'logout' },
];

export const NavMenu = () => {
  const navigate = useNavigate();
  const logout = useLogout();
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const role = useSelector(authSlice.selectors.selectRole);

  const items = role === 'OWNER' || role === 'ADMIN' ? ADMIN_ITEMS : USER_ITEMS;

  const handleSelect = (item: NavMenuItem) => {
    if (item.action === 'logout') {
      setLogoutConfirmOpen(true);
      return;
    }
    if (item.path) {
      navigate(item.path);
    }
  };

  const handleConfirmLogout = () => {
    setLogoutConfirmOpen(false);
    logout();
  };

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
          {items.map((item) =>
            item.path || item.action ? (
              <Fragment key={item.label}>
                {item.action === 'logout' && <Dropdown.Divider />}
                <Dropdown.Item onClick={() => handleSelect(item)}>
                  {item.label}
                </Dropdown.Item>
              </Fragment>
            ) : (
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
            ),
          )}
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
