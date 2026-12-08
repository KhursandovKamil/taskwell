import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, InputText } from '@taskwell/ui';
import { apiClient } from '@api/client';
import type { ResetPasswordRequest } from '@modules/auth/_types';

interface FormTouched {
  tempPassword: boolean;
  newPassword: boolean;
}

export const ResetPasswordPage = () => {
  const navigate = useNavigate();

  const [tempPassword, setTempPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [touched, setTouched] = useState<FormTouched>({
    tempPassword: false,
    newPassword: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const tempPasswordMissing = tempPassword.length === 0;
  const newPasswordMissing = newPassword.length === 0;
  const showTempPasswordError =
    (touched.tempPassword || submitted) && tempPasswordMissing;
  const showNewPasswordError =
    (touched.newPassword || submitted) && newPasswordMissing;
  const isValid = !tempPasswordMissing && !newPasswordMissing;
  const tempPasswordErrorMessage = 'Temporary password is required';
  const newPasswordErrorMessage = 'New password is required';

  const handleTempPasswordChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setTempPassword(event.target.value);
    },
    [],
  );

  const handleNewPasswordChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setNewPassword(event.target.value);
    },
    [],
  );

  const handleTempPasswordBlur = useCallback(() => {
    setTouched((touched) => ({ ...touched, tempPassword: true }));
  }, []);

  const handleNewPasswordBlur = useCallback(() => {
    setTouched((touched) => ({ ...touched, newPassword: true }));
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

      const request: ResetPasswordRequest = {
        tempPassword,
        newPassword,
      };

      setLoading(true);
      try {
        await apiClient.post<ResetPasswordRequest>(
          '/auth/reset-password',
          request,
          { withCredentials: true },
        );
        setSuccess(true);
        navigate('/login');
      } catch (error) {
        setError(
          error instanceof Error ? error.message : 'Password reset failed.',
        );
      } finally {
        setLoading(false);
      }
    },
    [navigate, tempPassword, newPassword, isValid],
  );

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="w-full max-w-md p-6 border border-[var(--ts-color-border)] rounded-lg bg-[var(--ts-color-surface)] shadow-sm space-y-3 text-center">
          <h2 className="text-xl font-semibold text-[var(--ts-color-text)]">
            Password reset
          </h2>
          <p className="text-sm text-[var(--ts-color-text-muted)]">
            Your password has been reset. Redirecting to sign in…
          </p>
          <Button
            data-testid="reset-password-success"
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
          Reset your password
        </h2>
        <p className="text-sm text-[var(--ts-color-text-muted)]">
          Enter your temporary password and choose a new password.
        </p>

        <div className="space-y-2">
          <label
            htmlFor="reset-password-temp-password"
            className="text-sm font-medium text-[var(--ts-color-text-muted)]"
          >
            Temporary password
          </label>
          <InputText
            id="reset-password-temp-password"
            data-testid="reset-password-temp-password"
            autoComplete="current-password"
            type="password"
            value={tempPassword}
            onChange={handleTempPasswordChange}
            onBlur={handleTempPasswordBlur}
            disabled={loading}
            isInvalid={showTempPasswordError}
          />
          {showTempPasswordError && (
            <p
              data-testid="reset-password-temp-password-error"
              className="text-xs text-[var(--ts-color-danger)]"
            >
              {tempPasswordErrorMessage}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label
            htmlFor="reset-password-new-password"
            className="text-sm font-medium text-[var(--ts-color-text-muted)]"
          >
            New password
          </label>
          <InputText
            id="reset-password-new-password"
            data-testid="reset-password-new-password"
            autoComplete="new-password"
            type="password"
            value={newPassword}
            onChange={handleNewPasswordChange}
            onBlur={handleNewPasswordBlur}
            disabled={loading}
            isInvalid={showNewPasswordError}
          />
          {showNewPasswordError && (
            <p
              data-testid="reset-password-new-password-error"
              className="text-xs text-[var(--ts-color-danger)]"
            >
              {newPasswordErrorMessage}
            </p>
          )}
        </div>

        {error && (
          <p
            data-testid="reset-password-error"
            role="alert"
            className="text-xs text-[var(--ts-color-danger)] bg-[var(--ts-color-danger)]/10 border border-[var(--ts-color-danger)]/30 rounded p-3"
          >
            {error}
          </p>
        )}

        <Button
          data-testid="reset-password-submit"
          type="submit"
          variant="primary"
          disabled={loading || !isValid}
        >
          {loading ? 'Resetting…' : 'Reset password'}
        </Button>
      </form>
    </div>
  );
};

ResetPasswordPage.displayName = 'ResetPasswordPage';
