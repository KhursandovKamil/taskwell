import '@testing-library/jest-dom';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import * as React from 'react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { useNavigate } from 'react-router-dom';
import { NavMenu } from './NavMenu';
import { authSlice, initialAuthState } from '@modules/auth/_slices/authSlice';
import type { Role } from '@modules/auth/_types';

jest.mock('react-router-dom', () => ({
  useNavigate: jest.fn(),
}));

jest.mock('@taskwell/ui', () => {
  const Ctx = React.createContext({ open: false, toggle: () => {} });
  const Dropdown: any = ({ children }: any) => {
    const [open, setOpen] = React.useState(false);
    return (
      <Ctx.Provider value={{ open, toggle: () => setOpen((o: boolean) => !o) }}>
        {children}
      </Ctx.Provider>
    );
  };
  Dropdown.Toggle = ({ children, bsPrefix, ...props }: any) => {
    const { toggle } = React.useContext(Ctx);
    return (
      <button
        type="button"
        onClick={toggle}
        {...props}
      >
        {children}
      </button>
    );
  };
  Dropdown.Menu = ({ children }: any) => {
    const { open } = React.useContext(Ctx);
    return open ? <div role="menu">{children}</div> : null;
  };
  Dropdown.Divider = () => <hr role="separator" />;
  Dropdown.Item = ({ children, as: As = 'button', ...props }: any) => (
    <As {...props}>{children}</As>
  );
  const Modal: any = ({ children, show }: any) =>
    show ? <div role="dialog">{children}</div> : null;
  Modal.Header = ({ children }: any) => <div>{children}</div>;
  Modal.Title = ({ children }: any) => <h2>{children}</h2>;
  Modal.Body = ({ children }: any) => <div>{children}</div>;
  Modal.Footer = ({ children }: any) => <div>{children}</div>;
  const Button = ({ children, variant, ...props }: any) => (
    <button
      type="button"
      {...props}
    >
      {children}
    </button>
  );
  const Tooltip = ({ content, children }: any) => {
    const [shown, setShown] = React.useState(false);
    return (
      <>
        {React.cloneElement(children, {
          onMouseEnter: () => setShown(true),
          onMouseLeave: () => setShown(false),
        })}
        {shown && <div role="tooltip">{content}</div>}
      </>
    );
  };
  return {
    Dropdown,
    Icon: () => <i data-testid="mock-icon" />,
    Modal,
    Button,
    Tooltip,
  };
});

const makeStore = (role: Role | null) =>
  configureStore({
    reducer: { [authSlice.name]: authSlice.reducer },
    preloadedState: {
      [authSlice.name]: { ...initialAuthState, role, isAuthenticated: true },
    },
  });

const renderMenu = (role: Role | null) => {
  const navigate = jest.fn();
  (useNavigate as jest.Mock).mockReturnValue(navigate);
  const store = makeStore(role);
  render(
    <Provider store={store}>
      <NavMenu />
    </Provider>,
  );
  return { navigate, store };
};

const openMenu = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Open main menu' }));

const labels = () =>
  Array.from(screen.getByRole('menu').children)
    .filter(
      (el) => !['separator', 'tooltip'].includes(el.getAttribute('role') ?? ''),
    )
    .map((el) => el.textContent);

describe('NavMenu', () => {
  afterEach(() => {
    cleanup();
  });

  it('keeps the menu closed until the bars button is clicked', () => {
    renderMenu('USER');
    expect(screen.queryByRole('menu')).toBeNull();
    openMenu();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it.each<Role>(['OWNER', 'ADMIN'])('shows the full menu for %s', (role) => {
    renderMenu(role);
    openMenu();
    expect(labels()).toEqual([
      'Manage tasks',
      'Notifications',
      'Settings',
      'Profile',
      'Logout',
    ]);
  });

  it('shows the reduced menu for USER', () => {
    renderMenu('USER');
    openMenu();
    expect(labels()).toEqual([
      'Manage tasks',
      'Notifications',
      'Profile',
      'Logout',
    ]);
  });

  it('falls back to the USER menu when role is missing', () => {
    renderMenu(null);
    openMenu();
    expect(screen.queryByText('Settings')).toBeNull();
  });

  it('navigates to /tasks and /notifications', () => {
    const { navigate } = renderMenu('ADMIN');
    openMenu();
    fireEvent.click(screen.getByText('Manage tasks'));
    expect(navigate).toHaveBeenCalledWith('/tasks');
    fireEvent.click(screen.getByText('Notifications'));
    expect(navigate).toHaveBeenCalledWith('/notifications');
  });

  it('does not navigate for label-only items', () => {
    const { navigate } = renderMenu('OWNER');
    openMenu();
    fireEvent.click(screen.getByText('Settings'));
    fireEvent.click(screen.getByText('Profile'));
    expect(navigate).not.toHaveBeenCalled();
  });

  it('renders a separator directly above Logout', () => {
    renderMenu('USER');
    openMenu();
    const logout = screen.getByText('Logout');
    expect(logout.previousElementSibling).toHaveAttribute('role', 'separator');
    expect(screen.getAllByRole('separator')).toHaveLength(1);
  });

  it.each(['Settings', 'Profile'])('grays out %s in italic', (label) => {
    renderMenu('OWNER');
    openMenu();
    const item = screen.getByText(label);
    expect(item).not.toHaveAttribute('title');
    expect(item.className).toContain('italic');
    expect(item.className).toContain('text-[var(--ts-color-text-muted)]');
  });

  it.each(['Settings', 'Profile'])(
    'shows the TODO tooltip on hover of %s',
    (label) => {
      renderMenu('OWNER');
      openMenu();
      expect(screen.queryByRole('tooltip')).toBeNull();
      fireEvent.mouseEnter(screen.getByText(label));
      expect(screen.getByRole('tooltip')).toHaveTextContent('TODO');
      fireEvent.mouseLeave(screen.getByText(label));
      expect(screen.queryByRole('tooltip')).toBeNull();
    },
  );

  it('does not add a TODO tooltip to linked items or Logout', () => {
    renderMenu('USER');
    openMenu();
    ['Manage tasks', 'Notifications', 'Logout'].forEach((l) => {
      fireEvent.mouseEnter(screen.getByText(l));
      expect(screen.queryByRole('tooltip')).toBeNull();
    });
  });

  it('opens a confirmation modal on Logout without logging out', () => {
    const { navigate, store } = renderMenu('USER');
    openMenu();
    fireEvent.click(screen.getByText('Logout'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(
      screen.getByText('Are you sure you want to leave?'),
    ).toBeInTheDocument();
    expect(store.getState()[authSlice.name].isAuthenticated).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('logs out and redirects to /login on Yes', () => {
    const { navigate, store } = renderMenu('USER');
    openMenu();
    fireEvent.click(screen.getByText('Logout'));
    fireEvent.click(screen.getByRole('button', { name: 'Yes' }));
    expect(store.getState()[authSlice.name].isAuthenticated).toBe(false);
    expect(navigate).toHaveBeenCalledWith('/login', { replace: true });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes the modal without logging out on No', () => {
    const { navigate, store } = renderMenu('USER');
    openMenu();
    fireEvent.click(screen.getByText('Logout'));
    fireEvent.click(screen.getByRole('button', { name: 'No' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(store.getState()[authSlice.name].isAuthenticated).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });
});
