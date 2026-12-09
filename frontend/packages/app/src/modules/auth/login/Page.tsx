import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Button, InputText } from '@taskwell/ui';
import { authSlice } from '@modules/auth/_slices';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormTouched {
  email: boolean;
  password: boolean;
}

export const LoginPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const loading = useSelector(authSlice.selectors.selectAuthLoading);
  const error = useSelector(authSlice.selectors.selectAuthError);
  const isAuthenticated = useSelector(
    authSlice.selectors.selectIsAuthenticated,
  );

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState<FormTouched>({
    email: false,
    password: false,
  });
  const [submitted, setSubmitted] = useState(false);

  const emailMissing = email.length === 0;
  const emailInvalid = email.length > 0 && !EMAIL_REGEX.test(email);
  const passwordMissing = password.length === 0;

  const showEmailError =
    (touched.email || submitted) && (emailMissing || emailInvalid);
  const showPasswordError = (touched.password || submitted) && passwordMissing;

  const isValid = !emailMissing && !emailInvalid && !passwordMissing;

  const emailErrorMessage = emailMissing
    ? 'Email is required'
    : 'Enter a valid email address';
  const passwordErrorMessage = 'Password is required';

  const handleEmailChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setEmail(event.target.value);
    },
    [],
  );

  const handlePasswordChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setPassword(event.target.value);
    },
    [],
  );

  const handleEmailBlur = useCallback(() => {
    setTouched((touched) => ({ ...touched, email: true }));
  }, []);

  const handlePasswordBlur = useCallback(() => {
    setTouched((touched) => ({ ...touched, password: true }));
  }, []);

  const handleSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setSubmitted(true);
      if (!isValid) {
        return;
      }
      dispatch(authSlice.actions.loginRequest({ email, password }));
    },
    [dispatch, email, password, isValid],
  );

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  if (isAuthenticated) {
    return null;
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md p-6 border border-[var(--ts-color-border)] rounded-lg bg-[var(--ts-color-surface)] shadow-sm space-y-5"
      >
        <h2 className="text-xl font-semibold text-[var(--ts-color-text)]">
          Log in
        </h2>

        <div className="space-y-2">
          <label
            htmlFor="login-email"
            className="text-sm font-medium text-[var(--ts-color-text-muted)]"
          >
            Email
          </label>
          <InputText
            id="login-email"
            data-testid="login-email"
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
              data-testid="login-email-error"
              className="text-xs text-[var(--ts-color-danger)]"
            >
              {emailErrorMessage}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label
            htmlFor="login-password"
            className="text-sm font-medium text-[var(--ts-color-text-muted)]"
          >
            Password
          </label>
          <InputText
            id="login-password"
            data-testid="login-password"
            autoComplete="current-password"
            type="password"
            value={password}
            onChange={handlePasswordChange}
            onBlur={handlePasswordBlur}
            disabled={loading}
            isInvalid={showPasswordError}
          />
          {showPasswordError && (
            <p
              data-testid="login-password-error"
              className="text-xs text-[var(--ts-color-danger)]"
            >
              {passwordErrorMessage}
            </p>
          )}
        </div>

        {error && (
          <p
            data-testid="login-error"
            role="alert"
            className="text-xs text-[var(--ts-color-danger)] bg-[var(--ts-color-danger)]/10 border border-[var(--ts-color-danger)]/30 rounded p-3"
          >
            {error}
          </p>
        )}

        <div className="flex items-center justify-between">
          <Button
            data-testid="login-submit"
            type="submit"
            variant="primary"
            disabled={loading || !isValid}
          >
            {loading ? 'In progress …' : 'Submit'}
          </Button>

          <span className="text-sm text-[var(--ts-color-text-muted)]">
            or{' '}
            <Link
              to="/signup"
              data-testid="login-register-link"
              className="text-[var(--ts-color-primary)] hover:underline"
            >
              Register new account
            </Link>
          </span>
        </div>

        <div>
          <Link
            to="/forgot-password"
            data-testid="login-forgot-password-link"
            className="text-sm text-[var(--ts-color-primary)] hover:underline"
          >
            Forgot password?
          </Link>
        </div>
      </form>
    </div>
  );
};

LoginPage.displayName = 'LoginPage';
