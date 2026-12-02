import '@testing-library/jest-dom';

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

import { render, screen, cleanup } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { AppHeader } from './AppHeader';
import { notificationsSlice } from '@modules/notifications/_slices';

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

jest.mock('./ThemeSwitcher', () => ({
  ThemeSwitcher: jest.fn(() => <div data-testid="mock-theme-switcher" />),
}));

const makeStore = (unreadCount = 0) =>
  configureStore({
    reducer: {
      '@notifications/notifications': notificationsSlice.reducer,
    },
    preloadedState: {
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
});
