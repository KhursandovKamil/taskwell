import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { apiClient } from '@api/client';
import { SignupPage } from './Page';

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

const fillForm = () => {
  fireEvent.change(screen.getByTestId('signup-email'), {
    target: { value: 'user@example.com' },
  });
  fireEvent.change(screen.getByTestId('signup-password'), {
    target: { value: 'password1' },
  });
  fireEvent.change(screen.getByTestId('signup-first-name'), {
    target: { value: 'Jane' },
  });
  fireEvent.change(screen.getByTestId('signup-last-name'), {
    target: { value: 'Doe' },
  });
};

function renderPage() {
  return render(
    <BrowserRouter>
      <SignupPage />
    </BrowserRouter>,
  );
}

describe('SignupPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.history.pushState({}, '', '/signup');
    postMock.mockReset();
    postMock.mockResolvedValue({ data: { accountId: 'acc-1' } });
  });

  afterEach(() => {
    cleanup();
  });

  it('links back to the login page', () => {
    renderPage();
    expect(screen.getByTestId('signup-login-link')).toHaveAttribute(
      'href',
      '/login',
    );
  });

  it('renders all form fields and a submit button', () => {
    renderPage();
    expect(screen.getByTestId('signup-email')).toBeInTheDocument();
    expect(screen.getByTestId('signup-password')).toBeInTheDocument();
    expect(screen.getByTestId('signup-first-name')).toBeInTheDocument();
    expect(screen.getByTestId('signup-last-name')).toBeInTheDocument();
    expect(screen.getByTestId('signup-submit')).toBeInTheDocument();
  });

  it('disables the submit button until all fields are valid', () => {
    renderPage();
    const submit = screen.getByTestId('signup-submit');
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByTestId('signup-email'), {
      target: { value: 'user@example.com' },
    });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByTestId('signup-password'), {
      target: { value: 'password1' },
    });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByTestId('signup-first-name'), {
      target: { value: 'Jane' },
    });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByTestId('signup-last-name'), {
      target: { value: 'Doe' },
    });
    expect(submit).not.toBeDisabled();
  });

  it('shows inline validation errors on blur and does not call the API when the form is invalid', () => {
    renderPage();
    fireEvent.blur(screen.getByTestId('signup-email'));
    fireEvent.blur(screen.getByTestId('signup-password'));
    fireEvent.blur(screen.getByTestId('signup-first-name'));
    fireEvent.blur(screen.getByTestId('signup-last-name'));

    expect(screen.getByTestId('signup-email-error')).toHaveTextContent(
      'Email is required',
    );
    expect(screen.getByTestId('signup-password-error')).toHaveTextContent(
      'Password is required',
    );
    expect(screen.getByTestId('signup-first-name-error')).toHaveTextContent(
      'First name is required',
    );
    expect(screen.getByTestId('signup-last-name-error')).toHaveTextContent(
      'Last name is required',
    );
    expect(postMock).not.toHaveBeenCalled();
  });

  it('shows an email format error and a password min-length error', () => {
    renderPage();
    fireEvent.change(screen.getByTestId('signup-email'), {
      target: { value: 'not-an-email' },
    });
    fireEvent.blur(screen.getByTestId('signup-email'));
    expect(screen.getByTestId('signup-email-error')).toHaveTextContent(
      'Enter a valid email address',
    );

    fireEvent.change(screen.getByTestId('signup-password'), {
      target: { value: 'short' },
    });
    fireEvent.blur(screen.getByTestId('signup-password'));
    expect(screen.getByTestId('signup-password-error')).toHaveTextContent(
      'Password must be at least 8 characters',
    );
    expect(postMock).not.toHaveBeenCalled();
  });

  it('calls the signup API with withCredentials on submit', async () => {
    renderPage();
    fillForm();
    fireEvent.click(screen.getByTestId('signup-submit'));

    expect(postMock).toHaveBeenCalledTimes(1);
    expect(postMock).toHaveBeenCalledWith(
      '/auth/signup',
      {
        email: 'user@example.com',
        password: 'password1',
        firstName: 'Jane',
        lastName: 'Doe',
      },
      { withCredentials: true },
    );
  });

  it('redirects to /verify-email with the account context on success', async () => {
    const pushStateSpy = jest.spyOn(window.history, 'pushState');
    renderPage();
    fillForm();
    fireEvent.click(screen.getByTestId('signup-submit'));

    await waitFor(() => expect(window.location.pathname).toBe('/verify-email'));
    expect(pushStateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        usr: expect.objectContaining({ accountId: 'acc-1' }),
      }),
      expect.anything(),
      '/verify-email',
    );
    pushStateSpy.mockRestore();
  });

  it('shows the API error and does not redirect when signup fails', async () => {
    postMock.mockRejectedValueOnce(new Error('Email already in use'));
    renderPage();
    fillForm();
    fireEvent.click(screen.getByTestId('signup-submit'));

    await waitFor(() =>
      expect(screen.getByTestId('signup-error')).toHaveTextContent(
        'Email already in use',
      ),
    );
    expect(window.location.pathname).not.toBe('/verify-email');
  });

  it('disables the submit button while the signup request is in flight', async () => {
    let resolvePending!: () => void;
    const pending = new Promise<void>((resolve) => {
      resolvePending = resolve;
    });
    postMock.mockReturnValue(pending as any);

    renderPage();
    fillForm();
    const submit = screen.getByTestId('signup-submit');
    fireEvent.click(submit);
    expect(submit).toBeDisabled();

    resolvePending();
    await waitFor(() => expect(submit).not.toBeDisabled());
  });
});
