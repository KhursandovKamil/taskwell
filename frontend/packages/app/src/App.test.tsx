import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { App } from './App';
import { clearAccessToken, setAccessToken } from '@modules/auth/_api/authToken';

jest.mock('@taskwell/ui', () => ({
  PageLayout: ({ header, children }: any) => (
    <div>
      {header ? <header>{header}</header> : null}
      <main>{children}</main>
    </div>
  ),
}));
jest.mock('@/app/AppHeader', () => ({
  AppHeader: () => <div data-testid="app-header" />,
}));
jest.mock('@modules/tasks/details/TaskPopup', () => ({
  TaskPopup: () => null,
}));
jest.mock('@modules/websocket/_ui', () => ({
  ToastStack: () => null,
}));
jest.mock('@modules/websocket/_hooks/useWebSocketListener', () => ({
  useWebSocketListener: () => undefined,
}));
jest.mock('@modules/auth/login', () => ({
  LoginPage: () => <div>login page</div>,
}));
jest.mock('@modules/auth/signup', () => ({
  SignupPage: () => <div>signup page</div>,
}));
jest.mock('@modules/auth/verify-email', () => ({
  VerifyEmailPage: () => <div>verify page</div>,
}));
jest.mock('@modules/auth/forgot-password', () => ({
  ForgotPasswordPage: () => <div>forgot page</div>,
}));
jest.mock('@modules/auth/reset-password', () => ({
  ResetPasswordPage: () => <div>reset page</div>,
}));
jest.mock('@modules/auth/register-user', () => ({
  RegisterUserPage: () => <div>register page</div>,
}));
jest.mock('@modules/tasks/board', () => ({
  DashboardBoard: () => <div>board</div>,
}));
jest.mock('@modules/tasks/table/TasksTable', () => ({
  TasksTable: () => <div>table</div>,
}));
jest.mock('@modules/notifications/list', () => ({
  NotificationsListPage: () => <div>notifications</div>,
}));

const renderAt = (path: string) => {
  window.history.pushState({}, '', path);
  const store = configureStore({
    reducer: () => ({
      '@auth/auth': { isAuthenticated: false, initializing: false },
    }),
  });

  return render(
    <Provider store={store}>
      <App />
    </Provider>,
  );
};

describe('App layouts', () => {
  beforeEach(() => {
    clearAccessToken();
  });

  it.each([
    ['/login', 'login page'],
    ['/signup', 'signup page'],
    ['/verify-email', 'verify page'],
    ['/forgot-password', 'forgot page'],
    ['/reset-password', 'reset page'],
  ])('renders %s with the auth layout and no header', (path, text) => {
    renderAt(path);

    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByTestId('app-header')).toBeNull();
  });

  it('renders register-user with the auth layout and no header', () => {
    setAccessToken('token');
    renderAt('/register-user');

    expect(screen.getByText('register page')).toBeInTheDocument();
    expect(screen.queryByTestId('app-header')).toBeNull();
  });

  it('renders main routes with the header', () => {
    setAccessToken('token');
    renderAt('/tasks');

    expect(screen.getByText('table')).toBeInTheDocument();
    expect(screen.getByTestId('app-header')).toBeInTheDocument();
  });
});
