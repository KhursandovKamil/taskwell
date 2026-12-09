import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Dropdown, Icon } from '@taskwell/ui';
import { authSlice, selectRole } from '@modules/auth/_slices/authSlice';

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
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const role = useSelector(selectRole);

  const items = role === 'OWNER' || role === 'ADMIN' ? ADMIN_ITEMS : USER_ITEMS;

  const handleSelect = (item: NavMenuItem) => {
    if (item.action === 'logout') {
      dispatch(authSlice.actions.logout());
      navigate('/login', { replace: true });
      return;
    }
    if (item.path) {
      navigate(item.path);
    }
  };

  return (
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
            <Dropdown.Item
              key={item.label}
              onClick={() => handleSelect(item)}
            >
              {item.label}
            </Dropdown.Item>
          ) : (
            <Dropdown.Item
              key={item.label}
              as="span"
              role="presentation"
            >
              {item.label}
            </Dropdown.Item>
          ),
        )}
      </Dropdown.Menu>
    </Dropdown>
  );
};

NavMenu.displayName = 'NavMenu';
