import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { apiClient } from '@api/client';
import { VerifyEmailPage } from './Page';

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
      <VerifyEmailPage />
    </BrowserRouter>,
  );
}

describe('VerifyEmailPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.history.pushState({}, '', '/verify-email');
    postMock.mockReset();
    postMock.mockResolvedValue({});
  });

  afterEach(() => {
    cleanup();
  });

  it('renders the token field and submit button', () => {
    renderPage();
    expect(screen.getByTestId('verify-email-token')).toBeInTheDocument();
    expect(screen.getByTestId('verify-email-submit')).toBeInTheDocument();
  });

  it('disables the submit button until the token is entered', () => {
    renderPage();
    const submit = screen.getByTestId('verify-email-submit');
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByTestId('verify-email-token'), {
      target: { value: 'abc123' },
    });
    expect(submit).not.toBeDisabled();
  });

  it('shows an inline validation error on blur and does not call the API when empty', () => {
    renderPage();
    fireEvent.blur(screen.getByTestId('verify-email-token'));

    expect(screen.getByTestId('verify-email-token-error')).toHaveTextContent(
      'Verification token is required',
    );
    expect(postMock).not.toHaveBeenCalled();
  });

  it('clears the token error once a token is entered', () => {
    renderPage();
    fireEvent.blur(screen.getByTestId('verify-email-token'));
    expect(screen.getByTestId('verify-email-token-error')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('verify-email-token'), {
      target: { value: 'abc123' },
    });
    expect(screen.queryByTestId('verify-email-token-error')).toBeNull();
  });

  it('calls the verify-email API with withCredentials on submit', async () => {
    renderPage();
    fireEvent.change(screen.getByTestId('verify-email-token'), {
      target: { value: 'token-123' },
    });
    fireEvent.click(screen.getByTestId('verify-email-submit'));

    expect(postMock).toHaveBeenCalledTimes(1);
    expect(postMock).toHaveBeenCalledWith(
      '/auth/verify-email',
      { token: 'token-123' },
      { withCredentials: true },
    );
  });

  it('shows a success state and redirects to /login on success', async () => {
    renderPage();
    fireEvent.change(screen.getByTestId('verify-email-token'), {
      target: { value: 'token-123' },
    });
    fireEvent.click(screen.getByTestId('verify-email-submit'));

    await waitFor(() =>
      expect(screen.getByTestId('verify-email-success')).toBeInTheDocument(),
    );
    await waitFor(() => expect(window.location.pathname).toBe('/login'));
  });

  it('shows the API error and does not redirect on failure', async () => {
    postMock.mockRejectedValueOnce(new Error('Invalid token'));
    renderPage();
    fireEvent.change(screen.getByTestId('verify-email-token'), {
      target: { value: 'token-123' },
    });
    fireEvent.click(screen.getByTestId('verify-email-submit'));

    await waitFor(() =>
      expect(screen.getByTestId('verify-email-error')).toHaveTextContent(
        'Invalid token',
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
    fireEvent.change(screen.getByTestId('verify-email-token'), {
      target: { value: 'token-123' },
    });
    const submit = screen.getByTestId('verify-email-submit');
    fireEvent.click(submit);
    expect(submit).toBeDisabled();

    resolvePending();
    await waitFor(() =>
      expect(screen.getByTestId('verify-email-success')).toBeInTheDocument(),
    );
  });
});
