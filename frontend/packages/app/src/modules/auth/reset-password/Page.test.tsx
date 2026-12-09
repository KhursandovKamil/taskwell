import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { apiClient } from '@api/client';
import { ResetPasswordPage } from './Page';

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
  fireEvent.change(screen.getByTestId('reset-password-email'), {
    target: { value: 'user@example.com' },
  });
  fireEvent.change(screen.getByTestId('reset-password-temp-password'), {
    target: { value: 'temp-password-123' },
  });
  fireEvent.change(screen.getByTestId('reset-password-new-password'), {
    target: { value: 'newPassword1' },
  });
};

function renderPage() {
  return render(
    <BrowserRouter>
      <ResetPasswordPage />
    </BrowserRouter>,
  );
}

describe('ResetPasswordPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.history.pushState({}, '', '/reset-password');
    postMock.mockReset();
    postMock.mockResolvedValue({});
  });

  afterEach(() => {
    cleanup();
  });

  it('renders email, both password fields and submit button', () => {
    renderPage();
    expect(screen.getByTestId('reset-password-email')).toBeInTheDocument();
    expect(
      screen.getByTestId('reset-password-temp-password'),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('reset-password-new-password'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('reset-password-submit')).toBeInTheDocument();
  });

  it('disables the submit button until all fields are filled', () => {
    renderPage();
    const submit = screen.getByTestId('reset-password-submit');
    expect(submit).toBeDisabled();

    fillForm();
    expect(submit).not.toBeDisabled();
  });

  it('shows inline validation errors on blur and does not call the API when empty', () => {
    renderPage();
    fireEvent.blur(screen.getByTestId('reset-password-temp-password'));
    fireEvent.blur(screen.getByTestId('reset-password-new-password'));

    expect(
      screen.getByTestId('reset-password-temp-password-error'),
    ).toHaveTextContent('Temporary password is required');
    expect(
      screen.getByTestId('reset-password-new-password-error'),
    ).toHaveTextContent('New password is required');
    expect(postMock).not.toHaveBeenCalled();
  });

  it('shows email validation errors for missing and malformed email', () => {
    renderPage();
    const email = screen.getByTestId('reset-password-email');
    fireEvent.blur(email);
    expect(screen.getByTestId('reset-password-email-error')).toHaveTextContent(
      'Email is required',
    );

    fireEvent.change(email, { target: { value: 'not-an-email' } });
    expect(screen.getByTestId('reset-password-email-error')).toHaveTextContent(
      'Enter a valid email address',
    );
  });

  it('keeps submit disabled and skips the API when email is invalid', () => {
    renderPage();
    fillForm();
    fireEvent.change(screen.getByTestId('reset-password-email'), {
      target: { value: 'bad' },
    });
    expect(screen.getByTestId('reset-password-submit')).toBeDisabled();
    expect(postMock).not.toHaveBeenCalled();
  });

  it('calls the reset-password API with withCredentials on submit', async () => {
    renderPage();
    fillForm();
    fireEvent.click(screen.getByTestId('reset-password-submit'));

    expect(postMock).toHaveBeenCalledTimes(1);
    expect(postMock).toHaveBeenCalledWith(
      '/auth/reset-password',
      {
        email: 'user@example.com',
        tempPassword: 'temp-password-123',
        newPassword: 'newPassword1',
      },
      { withCredentials: true },
    );
  });

  it('shows a success state and redirects to /login on success', async () => {
    renderPage();
    fillForm();
    fireEvent.click(screen.getByTestId('reset-password-submit'));

    await waitFor(() =>
      expect(screen.getByTestId('reset-password-success')).toBeInTheDocument(),
    );
    await waitFor(() => expect(window.location.pathname).toBe('/login'));
  });

  it('shows the API error and does not redirect on failure', async () => {
    postMock.mockRejectedValueOnce(new Error('Invalid temporary password'));
    renderPage();
    fillForm();
    fireEvent.click(screen.getByTestId('reset-password-submit'));

    await waitFor(() =>
      expect(screen.getByTestId('reset-password-error')).toHaveTextContent(
        'Invalid temporary password',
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
    fillForm();
    const submit = screen.getByTestId('reset-password-submit');
    fireEvent.click(submit);
    expect(submit).toBeDisabled();

    resolvePending();
    await waitFor(() =>
      expect(screen.getByTestId('reset-password-success')).toBeInTheDocument(),
    );
  });
});
