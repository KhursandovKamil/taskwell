import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { apiClient } from '@api/client';
import { ForgotPasswordPage } from './Page';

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

function renderPage() {
  return render(
    <BrowserRouter>
      <ForgotPasswordPage />
    </BrowserRouter>,
  );
}

describe('ForgotPasswordPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.history.pushState({}, '', '/forgot-password');
    postMock.mockReset();
    postMock.mockResolvedValue({});
  });

  afterEach(() => {
    cleanup();
  });

  it('renders the email field and submit button', () => {
    renderPage();
    expect(screen.getByTestId('forgot-password-email')).toBeInTheDocument();
    expect(screen.getByTestId('forgot-password-submit')).toBeInTheDocument();
  });

  it('disables the submit button until a valid email is entered', () => {
    renderPage();
    const submit = screen.getByTestId('forgot-password-submit');
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByTestId('forgot-password-email'), {
      target: { value: 'not-an-email' },
    });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByTestId('forgot-password-email'), {
      target: { value: 'user@example.com' },
    });
    expect(submit).not.toBeDisabled();
  });

  it('shows inline validation errors on blur and does not call the API when empty', () => {
    renderPage();
    fireEvent.blur(screen.getByTestId('forgot-password-email'));

    expect(screen.getByTestId('forgot-password-email-error')).toHaveTextContent(
      'Email is required',
    );
    expect(postMock).not.toHaveBeenCalled();
  });

  it('shows an email format error for an invalid email', () => {
    renderPage();
    fireEvent.change(screen.getByTestId('forgot-password-email'), {
      target: { value: 'not-an-email' },
    });
    fireEvent.blur(screen.getByTestId('forgot-password-email'));
    expect(screen.getByTestId('forgot-password-email-error')).toHaveTextContent(
      'Enter a valid email address',
    );
    expect(postMock).not.toHaveBeenCalled();
  });

  it('calls the forgot-password API with withCredentials on submit', async () => {
    renderPage();
    fireEvent.change(screen.getByTestId('forgot-password-email'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.click(screen.getByTestId('forgot-password-submit'));

    expect(postMock).toHaveBeenCalledTimes(1);
    expect(postMock).toHaveBeenCalledWith(
      '/auth/forgot-password',
      { email: 'user@example.com' },
      { withCredentials: true },
    );
  });

  it('shows a success state and redirects to /login on success', async () => {
    renderPage();
    fireEvent.change(screen.getByTestId('forgot-password-email'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.click(screen.getByTestId('forgot-password-submit'));

    await waitFor(() =>
      expect(screen.getByTestId('forgot-password-success')).toBeInTheDocument(),
    );
    await waitFor(() => expect(window.location.pathname).toBe('/login'));
  });

  it('shows the API error and does not redirect on failure', async () => {
    postMock.mockRejectedValueOnce(new Error('Email not found'));
    renderPage();
    fireEvent.change(screen.getByTestId('forgot-password-email'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.click(screen.getByTestId('forgot-password-submit'));

    await waitFor(() =>
      expect(screen.getByTestId('forgot-password-error')).toHaveTextContent(
        'Email not found',
      ),
    );
    expect(window.location.pathname).not.toBe('/login');
  });

  it('disables the submit button while the request is in flight', async () => {
    let resolvePending!: () => void;
    const pending = new Promise<void>((resolve) => {
      resolvePending = resolve;
    });
    postMock.mockReturnValue(pending as any);

    renderPage();
    fireEvent.change(screen.getByTestId('forgot-password-email'), {
      target: { value: 'user@example.com' },
    });
    const submit = screen.getByTestId('forgot-password-submit');
    fireEvent.click(submit);
    expect(submit).toBeDisabled();

    resolvePending();
    await waitFor(() =>
      expect(screen.getByTestId('forgot-password-success')).toBeInTheDocument(),
    );
  });
});
