import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, InputText } from '@taskwell/ui';
import { apiClient } from '@api/client';
import type { ForgotPasswordRequest } from '@modules/auth/_types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ForgotPasswordPage = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState({ email: false });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const emailMissing = email.length === 0;
  const emailInvalid = email.length > 0 && !EMAIL_REGEX.test(email);
  const showEmailError =
    (touched.email || submitted) && (emailMissing || emailInvalid);
  const isValid = !emailMissing && !emailInvalid;
  const emailErrorMessage = emailMissing
    ? 'Email is required'
    : 'Enter a valid email address';

  const handleEmailChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setEmail(event.target.value);
    },
    [],
  );

  const handleEmailBlur = useCallback(() => {
    setTouched({ email: true });
  }, []);

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setSubmitted(true);
      setError(null);
      setSuccess(false);

      if (!isValid) {
        return;
      }

      const request: ForgotPasswordRequest = { email };

      setLoading(true);
      try {
        await apiClient.post<ForgotPasswordRequest>(
          '/auth/forgot-password',
          request,
          { withCredentials: true },
        );
        setSuccess(true);
        navigate('/login');
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : 'Could not send a temporary password.',
        );
      } finally {
        setLoading(false);
      }
    },
    [navigate, email, isValid],
  );

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="w-full max-w-md p-6 border border-[var(--ts-color-border)] rounded-lg bg-[var(--ts-color-surface)] shadow-sm space-y-3 text-center">
          <h2 className="text-xl font-semibold text-[var(--ts-color-text)]">
            Temporary password sent
          </h2>
          <p className="text-sm text-[var(--ts-color-text-muted)]">
            If an account exists for this email, a temporary password has been
            sent. Redirecting to sign in…
          </p>
          <Button
            data-testid="forgot-password-success"
            type="button"
            variant="primary"
            disabled={loading}
            onClick={() => navigate('/login')}
          >
            Go to sign in
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md p-6 border border-[var(--ts-color-border)] rounded-lg bg-[var(--ts-color-surface)] shadow-sm space-y-5"
      >
        <h2 className="text-xl font-semibold text-[var(--ts-color-text)]">
          Forgot your password?
        </h2>
        <p className="text-sm text-[var(--ts-color-text-muted)]">
          Enter your email address to receive a temporary password.
        </p>

        <div className="space-y-2">
          <label
            htmlFor="forgot-password-email"
            className="text-sm font-medium text-[var(--ts-color-text-muted)]"
          >
            Email
          </label>
          <InputText
            id="forgot-password-email"
            data-testid="forgot-password-email"
            autoComplete="email"
            type="email"
            value={email}
            onChange={handleEmailChange}
            onBlur={handleEmailBlur}
            disabled={loading}
            isInvalid={showEmailError}
          />
          {showEmailError && (
            <p
              data-testid="forgot-password-email-error"
              className="text-xs text-[var(--ts-color-danger)]"
            >
              {emailErrorMessage}
            </p>
          )}
        </div>

        {error && (
          <p
            data-testid="forgot-password-error"
            role="alert"
            className="text-xs text-[var(--ts-color-danger)] bg-[var(--ts-color-danger)]/10 border border-[var(--ts-color-danger)]/30 rounded p-3"
          >
            {error}
          </p>
        )}

        <Button
          data-testid="forgot-password-submit"
          type="submit"
          variant="primary"
          disabled={loading || !isValid}
        >
          {loading ? 'Sending…' : 'Send temporary password'}
        </Button>
      </form>
    </div>
  );
};

ForgotPasswordPage.displayName = 'ForgotPasswordPage';
