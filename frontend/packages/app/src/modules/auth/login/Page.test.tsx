import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import { BrowserRouter } from 'react-router-dom';
import { apiClient } from '@api/client';
import { clearAccessToken, getAccessToken } from '@modules/auth/_api/authToken';
import { authSlice } from '@modules/auth/_slices';
import { authSaga } from '@modules/auth/_sagas';
import { LoginPage } from './Page';
import type { RootState } from '@store/store';

jest.mock('@api/client', () => ({
  apiClient: { post: jest.fn() },
}));

jest.mock('@taskwell/ui', () => ({
  Button: jest.fn(({ children, onClick, disabled, ...props }: any) => (
    <button
      data-testid="mock-button"
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  )),
  InputText: jest.fn((props: any) => <input {...props} />),
}));

const postMock = apiClient.post as jest.Mock;

const credentials = {
  user: {
    id: 'u-1',
    email: 'user@example.com',
    firstName: 'Jane',
    lastName: 'Doe',
    role: 'USER' as const,
  },
  account: { id: 'acc-1' },
  role: 'USER' as const,
};

function makeStore() {
  const sagaMiddleware = createSagaMiddleware();
  const store = configureStore({
    reducer: { '@auth/auth': authSlice.reducer },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ thunk: false, serializableCheck: false }).concat(
        sagaMiddleware,
      ),
  });
  sagaMiddleware.run(authSaga);
  return store;
}

function renderPage(store: ReturnType<typeof makeStore>) {
  return render(
    <Provider store={store}>
      <BrowserRouter>
        <LoginPage />
      </BrowserRouter>
    </Provider>,
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearAccessToken();
    window.history.pushState({}, '', '/login');
    postMock.mockReset();
    postMock.mockResolvedValue({
      data: { accessToken: 'access-token-1', ...credentials },
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders the email and password fields with a submit button', () => {
    const store = makeStore();
    renderPage(store);
    expect(screen.getByTestId('login-email')).toBeInTheDocument();
    expect(screen.getByTestId('login-password')).toBeInTheDocument();
    expect(screen.getByTestId('login-submit')).toBeInTheDocument();
  });

  it('links to the signup page', () => {
    const store = makeStore();
    renderPage(store);
    const link = screen.getByTestId('login-register-link');
    expect(link).toHaveAttribute('href', '/signup');
    fireEvent.click(link);
    expect(window.location.pathname).toBe('/signup');
  });

  it('links to the forgot password page', () => {
    const store = makeStore();
    renderPage(store);
    const link = screen.getByTestId('login-forgot-password-link');
    expect(link).toHaveTextContent('Forgot password?');
    expect(link).toHaveAttribute('href', '/forgot-password');
    fireEvent.click(link);
    expect(window.location.pathname).toBe('/forgot-password');
  });

  it('disables the submit button until both fields are valid', () => {
    const store = makeStore();
    renderPage(store);
    const submit = screen.getByTestId('login-submit');
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByTestId('login-email'), {
      target: { value: 'user@example.com' },
    });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByTestId('login-password'), {
      target: { value: 'secret' },
    });
    expect(submit).not.toBeDisabled();
  });

  it('shows inline validation errors on blur and does not call the API when fields are empty', () => {
    const store = makeStore();
    renderPage(store);
    fireEvent.blur(screen.getByTestId('login-email'));
    fireEvent.blur(screen.getByTestId('login-password'));

    expect(screen.getByTestId('login-email-error')).toHaveTextContent(
      'Email is required',
    );
    expect(screen.getByTestId('login-password-error')).toHaveTextContent(
      'Password is required',
    );
    expect(postMock).not.toHaveBeenCalled();
  });

  it('shows an email error for an invalid email and clears it once valid', () => {
    const store = makeStore();
    renderPage(store);
    fireEvent.change(screen.getByTestId('login-email'), {
      target: { value: 'not-an-email' },
    });
    fireEvent.blur(screen.getByTestId('login-email'));
    expect(screen.getByTestId('login-email-error')).toHaveTextContent(
      'Enter a valid email address',
    );
    expect(postMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByTestId('login-email'), {
      target: { value: 'user@example.com' },
    });
    expect(screen.queryByTestId('login-email-error')).toBeNull();
  });

  it('calls the login API with withCredentials and stores the access token on success', async () => {
    const store = makeStore();
    renderPage(store);
    fireEvent.change(screen.getByTestId('login-email'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByTestId('login-password'), {
      target: { value: 'secret' },
    });
    fireEvent.click(screen.getByTestId('login-submit'));

    expect(postMock).toHaveBeenCalledTimes(1);
    expect(postMock).toHaveBeenCalledWith(
      '/auth/login',
      { email: 'user@example.com', password: 'secret' },
      { withCredentials: true },
    );

    await waitFor(() => expect(getAccessToken()).toBe('access-token-1'));
  });

  it('redirects to / on successful login', async () => {
    const store = makeStore();
    renderPage(store);
    fireEvent.change(screen.getByTestId('login-email'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByTestId('login-password'), {
      target: { value: 'secret' },
    });
    fireEvent.click(screen.getByTestId('login-submit'));

    await waitFor(() => expect(getAccessToken()).toBe('access-token-1'));
    await waitFor(() => expect(window.location.pathname).toBe('/'));
  });

  it('shows the API error and keeps the token empty when login fails', async () => {
    const store = makeStore();
    postMock.mockRejectedValueOnce(new Error('Invalid credentials'));
    renderPage(store);
    fireEvent.change(screen.getByTestId('login-email'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByTestId('login-password'), {
      target: { value: 'wrong' },
    });
    fireEvent.click(screen.getByTestId('login-submit'));

    await waitFor(() =>
      expect(screen.getByTestId('login-error')).toHaveTextContent(
        'Invalid credentials',
      ),
    );
    expect(getAccessToken()).toBeNull();
    expect(window.location.pathname).not.toBe('/');
  });

  it('disables the submit button while the login request is in flight', async () => {
    let resolvePending!: () => void;
    const pending = new Promise<void>((resolve) => {
      resolvePending = resolve;
    });
    postMock.mockReturnValue(pending as any);

    const store = makeStore();
    renderPage(store);
    fireEvent.change(screen.getByTestId('login-email'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByTestId('login-password'), {
      target: { value: 'secret' },
    });
    const submit = screen.getByTestId('login-submit');
    fireEvent.click(submit);
    expect(submit).toBeDisabled();

    resolvePending();
    await waitFor(() => expect(submit).not.toBeDisabled());
  });
});
