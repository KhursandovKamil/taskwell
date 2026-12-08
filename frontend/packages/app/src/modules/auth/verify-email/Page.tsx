import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, InputText } from '@taskwell/ui';
import { apiClient } from '@api/client';
import type { VerifyEmailRequest } from '@modules/auth/_types';

export const VerifyEmailPage = () => {
  const navigate = useNavigate();

  const [token, setToken] = useState('');
  const [touched, setTouched] = useState({ token: false });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const tokenMissing = token.length === 0;
  const showTokenError = (touched.token || submitted) && tokenMissing;
  const isValid = !tokenMissing;
  const tokenErrorMessage = 'Verification token is required';

  const handleTokenChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setToken(event.target.value);
    },
    [],
  );

  const handleTokenBlur = useCallback(() => {
    setTouched({ token: true });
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

      setLoading(true);
      try {
        await apiClient.post<VerifyEmailRequest>(
          '/auth/verify-email',
          { token },
          { withCredentials: true },
        );
        setSuccess(true);
        navigate('/login');
      } catch (error) {
        setError(
          error instanceof Error ? error.message : 'Email verification failed.',
        );
      } finally {
        setLoading(false);
      }
    },
    [navigate, token, isValid],
  );

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="w-full max-w-md p-6 border border-[var(--ts-color-border)] rounded-lg bg-[var(--ts-color-surface)] shadow-sm space-y-3 text-center">
          <h2 className="text-xl font-semibold text-[var(--ts-color-text)]">
            Email verified
          </h2>
          <p className="text-sm text-[var(--ts-color-text-muted)]">
            Your email address has been verified. Redirecting to sign in…
          </p>
          <Button
            data-testid="verify-email-success"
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
          Verify your email
        </h2>
        <p className="text-sm text-[var(--ts-color-text-muted)]">
          Enter the verification code sent to your email address.
        </p>

        <div className="space-y-2">
          <label
            htmlFor="verify-email-token"
            className="text-sm font-medium text-[var(--ts-color-text-muted)]"
          >
            Verification token
          </label>
          <InputText
            id="verify-email-token"
            data-testid="verify-email-token"
            autoComplete="off"
            type="text"
            value={token}
            onChange={handleTokenChange}
            onBlur={handleTokenBlur}
            disabled={loading}
            isInvalid={showTokenError}
          />
          {showTokenError && (
            <p
              data-testid="verify-email-token-error"
              className="text-xs text-[var(--ts-color-danger)]"
            >
              {tokenErrorMessage}
            </p>
          )}
        </div>

        {error && (
          <p
            data-testid="verify-email-error"
            role="alert"
            className="text-xs text-[var(--ts-color-danger)] bg-[var(--ts-color-danger)]/10 border border-[var(--ts-color-danger)]/30 rounded p-3"
          >
            {error}
          </p>
        )}

        <Button
          data-testid="verify-email-submit"
          type="submit"
          variant="primary"
          disabled={loading || !isValid}
        >
          {loading ? 'Verifying…' : 'Verify email'}
        </Button>
      </form>
    </div>
  );
};

VerifyEmailPage.displayName = 'VerifyEmailPage';
