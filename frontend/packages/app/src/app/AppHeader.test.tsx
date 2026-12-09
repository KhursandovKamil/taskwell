import '@testing-library/jest-dom';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { useNavigate } from 'react-router-dom';
import { AppHeader } from './AppHeader';
import { authSlice, initialAuthState } from '@modules/auth/_slices/authSlice';
import { notificationsSlice } from '@modules/notifications/_slices';

jest.mock('react-router-dom', () => ({
  useNavigate: jest.fn(),
}));

jest.mock('@api/client', () => ({
  apiClient: { get: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));

jest.mock('../modules/themes/_styles/dark.css', () => {});
jest.mock('../modules/themes/_styles/light.css', () => {});
jest.mock('../modules/themes/_styles/nord.css', () => {});
jest.mock('../modules/themes/_styles/solarized-dark.css', () => {});
jest.mock('../modules/themes/_styles/solarized-light.css', () => {});
jest.mock('../modules/themes/_styles/dracula.css', () => {});
jest.mock('../modules/themes/_styles/rose-pine-moon.css', () => {});
jest.mock('../modules/themes/_styles/bootstrap-theme-overrides.css', () => {});

jest.mock('@taskwell/ui', () => ({
  Button: jest.fn(({ children, onClick, ...props }: any) => (
    <button
      data-testid="mock-button"
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  )),
  Icon: jest.fn(() => <i data-testid="mock-icon" />),
}));

jest.mock('./NavMenu', () => ({
  NavMenu: jest.fn(() => <div data-testid="mock-nav-menu" />),
}));

jest.mock('@modules/themes/_ui/ThemeSwitcher', () => ({
  ThemeSwitcher: jest.fn(() => <div data-testid="mock-theme-switcher" />),
}));

const makeStore = (unreadCount = 0, isAuthenticated = false) =>
  configureStore({
    reducer: {
      [authSlice.name]: authSlice.reducer,
      '@notifications/notifications': notificationsSlice.reducer,
    },
    preloadedState: {
      [authSlice.name]: { ...initialAuthState, isAuthenticated },
      '@notifications/notifications': {
        items: [],
        pagination: { page: 1, size: 20, total: 0 },
        filters: { isRead: null, page: 1, size: 20 },
        loading: false,
        error: null,
        unreadCount,
      },
    },
  });

describe('AppHeader', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders the bell button next to the Create task button', () => {
    render(
      <Provider store={makeStore()}>
        <AppHeader
          isOpen={false}
          onToggle={jest.fn()}
        />
      </Provider>,
    );
    expect(screen.getByTestId('bell-button')).not.toBeNull();
    expect(screen.getByText('+ Create task')).not.toBeNull();
  });

  it('renders the navigation menu', () => {
    render(
      <Provider store={makeStore()}>
        <AppHeader
          isOpen={false}
          onToggle={jest.fn()}
        />
      </Provider>,
    );
    expect(screen.getByTestId('mock-nav-menu')).not.toBeNull();
  });

  it('hides Logout when unauthenticated', () => {
    render(
      <Provider store={makeStore(0, false)}>
        <AppHeader
          isOpen={false}
          onToggle={jest.fn()}
        />
      </Provider>,
    );
    expect(screen.queryByText('Logout')).toBeNull();
  });

  it('logs out and redirects to /login when Logout is clicked', () => {
    const navigate = jest.fn();
    (useNavigate as jest.Mock).mockReturnValue(navigate);
    const store = makeStore(0, true);
    render(
      <Provider store={store}>
        <AppHeader
          isOpen={false}
          onToggle={jest.fn()}
        />
      </Provider>,
    );
    fireEvent.click(screen.getByText('Logout'));
    expect(store.getState()[authSlice.name].isAuthenticated).toBe(false);
    expect(navigate).toHaveBeenCalledWith('/login', { replace: true });
  });
});
