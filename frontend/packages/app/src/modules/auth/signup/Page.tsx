import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, InputText } from '@taskwell/ui';
import { apiClient } from '@api/client';
import type { SignupResponse } from '@modules/auth/_types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;

interface SignupForm {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

interface FormTouched {
  email: boolean;
  password: boolean;
  firstName: boolean;
  lastName: boolean;
}

export const SignupPage = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState<SignupForm>({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
  });
  const [touched, setTouched] = useState<FormTouched>({
    email: false,
    password: false,
    firstName: false,
    lastName: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailMissing = form.email.length === 0;
  const emailInvalid = form.email.length > 0 && !EMAIL_REGEX.test(form.email);
  const passwordMissing = form.password.length === 0;
  const passwordTooShort =
    form.password.length > 0 && form.password.length < PASSWORD_MIN_LENGTH;
  const firstNameMissing = form.firstName.length === 0;
  const lastNameMissing = form.lastName.length === 0;

  const showEmailError =
    (touched.email || submitted) && (emailMissing || emailInvalid);
  const showPasswordError =
    (touched.password || submitted) && (passwordMissing || passwordTooShort);
  const showFirstNameError =
    (touched.firstName || submitted) && firstNameMissing;
  const showLastNameError = (touched.lastName || submitted) && lastNameMissing;

  const isValid =
    !emailMissing &&
    !emailInvalid &&
    !passwordMissing &&
    !passwordTooShort &&
    !firstNameMissing &&
    !lastNameMissing;

  const emailErrorMessage = emailMissing
    ? 'Email is required'
    : 'Enter a valid email address';
  const passwordErrorMessage = passwordMissing
    ? 'Password is required'
    : `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
  const firstNameErrorMessage = 'First name is required';
  const lastNameErrorMessage = 'Last name is required';

  const handleEmailChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setForm((form) => ({ ...form, email: event.target.value }));
    },
    [],
  );

  const handlePasswordChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setForm((form) => ({ ...form, password: event.target.value }));
    },
    [],
  );

  const handleFirstNameChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setForm((form) => ({ ...form, firstName: event.target.value }));
    },
    [],
  );

  const handleLastNameChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setForm((form) => ({ ...form, lastName: event.target.value }));
    },
    [],
  );

  const handleEmailBlur = useCallback(() => {
    setTouched((touched) => ({ ...touched, email: true }));
  }, []);

  const handlePasswordBlur = useCallback(() => {
    setTouched((touched) => ({ ...touched, password: true }));
  }, []);

  const handleFirstNameBlur = useCallback(() => {
    setTouched((touched) => ({ ...touched, firstName: true }));
  }, []);

  const handleLastNameBlur = useCallback(() => {
    setTouched((touched) => ({ ...touched, lastName: true }));
  }, []);

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setSubmitted(true);
      setError(null);

      if (!isValid) {
        return;
      }

      setLoading(true);
      try {
        const response = await apiClient.post<SignupResponse>(
          '/auth/signup',
          {
            email: form.email,
            password: form.password,
            firstName: form.firstName,
            lastName: form.lastName,
          },
          { withCredentials: true },
        );

        navigate('/verify-email', {
          state: { accountId: response.data.accountId },
        });
      } catch (error) {
        setError(error instanceof Error ? error.message : 'Signup failed.');
      } finally {
        setLoading(false);
      }
    },
    [navigate, form, isValid],
  );

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md p-6 border border-[var(--ts-color-border)] rounded-lg bg-[var(--ts-color-surface)] shadow-sm space-y-5"
      >
        <h2 className="text-xl font-semibold text-[var(--ts-color-text)]">
          Create your Taskwell account
        </h2>

        <div className="space-y-2">
          <label
            htmlFor="signup-email"
            className="text-sm font-medium text-[var(--ts-color-text-muted)]"
          >
            Email
          </label>
          <InputText
            id="signup-email"
            data-testid="signup-email"
            autoComplete="email"
            type="email"
            value={form.email}
            onChange={handleEmailChange}
            onBlur={handleEmailBlur}
            disabled={loading}
            isInvalid={showEmailError}
          />
          {showEmailError && (
            <p
              data-testid="signup-email-error"
              className="text-xs text-[var(--ts-color-danger)]"
            >
              {emailErrorMessage}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label
            htmlFor="signup-password"
            className="text-sm font-medium text-[var(--ts-color-text-muted)]"
          >
            Password
          </label>
          <InputText
            id="signup-password"
            data-testid="signup-password"
            autoComplete="new-password"
            type="password"
            value={form.password}
            onChange={handlePasswordChange}
            onBlur={handlePasswordBlur}
            disabled={loading}
            isInvalid={showPasswordError}
          />
          {showPasswordError && (
            <p
              data-testid="signup-password-error"
              className="text-xs text-[var(--ts-color-danger)]"
            >
              {passwordErrorMessage}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label
            htmlFor="signup-first-name"
            className="text-sm font-medium text-[var(--ts-color-text-muted)]"
          >
            First name
          </label>
          <InputText
            id="signup-first-name"
            data-testid="signup-first-name"
            autoComplete="given-name"
            type="text"
            value={form.firstName}
            onChange={handleFirstNameChange}
            onBlur={handleFirstNameBlur}
            disabled={loading}
            isInvalid={showFirstNameError}
          />
          {showFirstNameError && (
            <p
              data-testid="signup-first-name-error"
              className="text-xs text-[var(--ts-color-danger)]"
            >
              {firstNameErrorMessage}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label
            htmlFor="signup-last-name"
            className="text-sm font-medium text-[var(--ts-color-text-muted)]"
          >
            Last name
          </label>
          <InputText
            id="signup-last-name"
            data-testid="signup-last-name"
            autoComplete="family-name"
            type="text"
            value={form.lastName}
            onChange={handleLastNameChange}
            onBlur={handleLastNameBlur}
            disabled={loading}
            isInvalid={showLastNameError}
          />
          {showLastNameError && (
            <p
              data-testid="signup-last-name-error"
              className="text-xs text-[var(--ts-color-danger)]"
            >
              {lastNameErrorMessage}
            </p>
          )}
        </div>

        {error && (
          <p
            data-testid="signup-error"
            role="alert"
            className="text-xs text-[var(--ts-color-danger)] bg-[var(--ts-color-danger)]/10 border border-[var(--ts-color-danger)]/30 rounded p-3"
          >
            {error}
          </p>
        )}

        <Button
          data-testid="signup-submit"
          type="submit"
          variant="primary"
          disabled={loading || !isValid}
        >
          {loading ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </div>
  );
};

SignupPage.displayName = 'SignupPage';
