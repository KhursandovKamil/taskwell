import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { BrowserRouter } from 'react-router-dom';
import { apiClient } from '@api/client';
import { authSlice } from '@modules/auth/_slices';
import { RegisterUserPage } from './Page';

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

function makeStore() {
  return configureStore({
    reducer: { '@auth/auth': authSlice.reducer },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ thunk: false, serializableCheck: false }),
  });
}

function renderPage(store: ReturnType<typeof makeStore>) {
  return render(
    <Provider store={store}>
      <BrowserRouter>
        <RegisterUserPage />
      </BrowserRouter>
    </Provider>,
  );
}

describe('RegisterUserPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.history.pushState({}, '', '/register-user');
    postMock.mockReset();
    postMock.mockResolvedValue({ data: { userId: 'u-1' } });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders email, password, first name, last name, role dropdown and submit button', () => {
    const store = makeStore();
    renderPage(store);
    expect(screen.getByTestId('register-user-email')).toBeInTheDocument();
    expect(screen.getByTestId('register-user-password')).toBeInTheDocument();
    expect(screen.getByTestId('register-user-first-name')).toBeInTheDocument();
    expect(screen.getByTestId('register-user-last-name')).toBeInTheDocument();
    expect(screen.getByTestId('register-user-role')).toBeInTheDocument();
    expect(screen.getByTestId('register-user-submit')).toBeInTheDocument();
  });

  it('defaults the role to USER and allows switching to ADMIN', () => {
    const store = makeStore();
    renderPage(store);
    const roleSelect = screen.getByTestId('register-user-role');
    expect(roleSelect).toHaveValue('USER');

    fireEvent.change(roleSelect, { target: { value: 'ADMIN' } });
    expect(roleSelect).toHaveValue('ADMIN');
  });

  it('disables the submit button until all required fields are valid', () => {
    const store = makeStore();
    renderPage(store);
    const submit = screen.getByTestId('register-user-submit');
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByTestId('register-user-email'), {
      target: { value: 'user@example.com' },
    });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByTestId('register-user-password'), {
      target: { value: 'secret' },
    });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByTestId('register-user-password'), {
      target: { value: 'password123' },
    });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByTestId('register-user-first-name'), {
      target: { value: 'Jane' },
    });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByTestId('register-user-last-name'), {
      target: { value: 'Doe' },
    });
    expect(submit).not.toBeDisabled();
  });

  it('shows inline validation errors on blur and does not call the API when fields are empty', () => {
    const store = makeStore();
    renderPage(store);
    fireEvent.blur(screen.getByTestId('register-user-email'));
    fireEvent.blur(screen.getByTestId('register-user-password'));
    fireEvent.blur(screen.getByTestId('register-user-first-name'));
    fireEvent.blur(screen.getByTestId('register-user-last-name'));

    expect(screen.getByTestId('register-user-email-error')).toHaveTextContent(
      'Email is required',
    );
    expect(
      screen.getByTestId('register-user-password-error'),
    ).toHaveTextContent('Password is required');
    expect(
      screen.getByTestId('register-user-first-name-error'),
    ).toHaveTextContent('First name is required');
    expect(
      screen.getByTestId('register-user-last-name-error'),
    ).toHaveTextContent('Last name is required');
    expect(postMock).not.toHaveBeenCalled();
  });

  it('shows an email error for an invalid email and clears it once valid', () => {
    const store = makeStore();
    renderPage(store);
    fireEvent.change(screen.getByTestId('register-user-email'), {
      target: { value: 'not-an-email' },
    });
    fireEvent.blur(screen.getByTestId('register-user-email'));
    expect(screen.getByTestId('register-user-email-error')).toHaveTextContent(
      'Enter a valid email address',
    );
    expect(postMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByTestId('register-user-email'), {
      target: { value: 'user@example.com' },
    });
    expect(screen.queryByTestId('register-user-email-error')).toBeNull();
  });

  it('shows a password error when the password is shorter than 8 characters', () => {
    const store = makeStore();
    renderPage(store);
    fireEvent.change(screen.getByTestId('register-user-password'), {
      target: { value: 'short' },
    });
    fireEvent.blur(screen.getByTestId('register-user-password'));
    expect(
      screen.getByTestId('register-user-password-error'),
    ).toHaveTextContent('Password must be at least 8 characters');
    expect(postMock).not.toHaveBeenCalled();
  });

  it('calls POST /auth/register-user with withCredentials on submit', async () => {
    const store = makeStore();
    renderPage(store);
    fireEvent.change(screen.getByTestId('register-user-email'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByTestId('register-user-password'), {
      target: { value: 'password123' },
    });
    fireEvent.change(screen.getByTestId('register-user-first-name'), {
      target: { value: 'Jane' },
    });
    fireEvent.change(screen.getByTestId('register-user-last-name'), {
      target: { value: 'Doe' },
    });
    fireEvent.change(screen.getByTestId('register-user-role'), {
      target: { value: 'ADMIN' },
    });
    fireEvent.click(screen.getByTestId('register-user-submit'));

    expect(postMock).toHaveBeenCalledTimes(1);
    expect(postMock).toHaveBeenCalledWith(
      '/auth/register-user',
      {
        email: 'user@example.com',
        password: 'password123',
        firstName: 'Jane',
        lastName: 'Doe',
        role: 'ADMIN',
      },
      { withCredentials: true },
    );
  });

  it('submits with the default USER role when the dropdown is untouched', async () => {
    const store = makeStore();
    renderPage(store);
    fireEvent.change(screen.getByTestId('register-user-email'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByTestId('register-user-password'), {
      target: { value: 'password123' },
    });
    fireEvent.change(screen.getByTestId('register-user-first-name'), {
      target: { value: 'Jane' },
    });
    fireEvent.change(screen.getByTestId('register-user-last-name'), {
      target: { value: 'Doe' },
    });
    fireEvent.click(screen.getByTestId('register-user-submit'));

    expect(postMock).toHaveBeenCalledWith(
      '/auth/register-user',
      expect.objectContaining({ role: 'USER' }),
      { withCredentials: true },
    );
  });

  it('redirects to /users on successful registration', async () => {
    const store = makeStore();
    renderPage(store);
    fireEvent.change(screen.getByTestId('register-user-email'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByTestId('register-user-password'), {
      target: { value: 'password123' },
    });
    fireEvent.change(screen.getByTestId('register-user-first-name'), {
      target: { value: 'Jane' },
    });
    fireEvent.change(screen.getByTestId('register-user-last-name'), {
      target: { value: 'Doe' },
    });
    fireEvent.click(screen.getByTestId('register-user-submit'));

    await waitFor(() => expect(window.location.pathname).toBe('/users'));
  });

  it('shows the API error and does not redirect when registration fails', async () => {
    const store = makeStore();
    postMock.mockRejectedValueOnce(new Error('Email already registered'));
    renderPage(store);
    fireEvent.change(screen.getByTestId('register-user-email'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByTestId('register-user-password'), {
      target: { value: 'password123' },
    });
    fireEvent.change(screen.getByTestId('register-user-first-name'), {
      target: { value: 'Jane' },
    });
    fireEvent.change(screen.getByTestId('register-user-last-name'), {
      target: { value: 'Doe' },
    });
    fireEvent.click(screen.getByTestId('register-user-submit'));

    await waitFor(() =>
      expect(screen.getByTestId('register-user-error')).toHaveTextContent(
        'Email already registered',
      ),
    );
    expect(window.location.pathname).not.toBe('/users');
  });

  it('disables the submit button while the request is in flight', async () => {
    let resolvePending!: () => void;
    const pending = new Promise<void>((resolve) => {
      resolvePending = resolve;
    });
    postMock.mockReturnValue(pending as any);

    const store = makeStore();
    renderPage(store);
    fireEvent.change(screen.getByTestId('register-user-email'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByTestId('register-user-password'), {
      target: { value: 'password123' },
    });
    fireEvent.change(screen.getByTestId('register-user-first-name'), {
      target: { value: 'Jane' },
    });
    fireEvent.change(screen.getByTestId('register-user-last-name'), {
      target: { value: 'Doe' },
    });
    const submit = screen.getByTestId('register-user-submit');
    fireEvent.click(submit);
    expect(submit).toBeDisabled();

    resolvePending();
    await waitFor(() => expect(submit).not.toBeDisabled());
  });
});
