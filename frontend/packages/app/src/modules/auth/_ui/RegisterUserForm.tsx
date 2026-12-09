import { useCallback, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, InputText } from '@taskwell/ui';
import type { Role } from '@modules/auth/_types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;

export interface RegisterUserFormData {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: Role;
}

interface FormTouched {
  username: boolean;
  email: boolean;
  password: boolean;
  firstName: boolean;
  lastName: boolean;
}

interface Props {
  editRole?: boolean;
  initRole?: Role;
  onSubmit: (form: RegisterUserFormData) => void;
  title: string;
  footer?: ReactNode;
}

export const RegisterUserForm = (props: Props) => {
  const { editRole, initRole, onSubmit, title, footer } = props;

  const navigate = useNavigate();

  const [form, setForm] = useState<RegisterUserFormData>({
    username: '',
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    role: initRole || 'USER',
  });
  const [touched, setTouched] = useState<FormTouched>({
    username: false,
    email: false,
    password: false,
    firstName: false,
    lastName: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const userNameInvalid = form.username.length > 255;
  const emailMissing = form.email.length === 0;
  const emailInvalid = form.email.length > 0 && !EMAIL_REGEX.test(form.email);
  const passwordMissing = form.password.length === 0;
  const passwordTooShort =
    form.password.length > 0 && form.password.length < PASSWORD_MIN_LENGTH;
  const firstNameMissing = form.firstName.length === 0;
  const lastNameMissing = form.lastName.length === 0;

  const showUserNameError = userNameInvalid;
  const showEmailError =
    (touched.email || submitted) && (emailMissing || emailInvalid);
  const showPasswordError =
    (touched.password || submitted) && (passwordMissing || passwordTooShort);
  const showFirstNameError =
    (touched.firstName || submitted) && firstNameMissing;
  const showLastNameError = (touched.lastName || submitted) && lastNameMissing;

  const isValid =
    !userNameInvalid &&
    !emailMissing &&
    !emailInvalid &&
    !passwordMissing &&
    !passwordTooShort &&
    !firstNameMissing &&
    !lastNameMissing;

  const userNameErrorMessage = userNameInvalid
    ? 'User name must not exceed 255 characters.'
    : '';
  const emailErrorMessage = emailMissing
    ? 'Email is required'
    : 'Enter a valid email address';
  const passwordErrorMessage = passwordMissing
    ? 'Password is required'
    : `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
  const firstNameErrorMessage = 'First name is required';
  const lastNameErrorMessage = 'Last name is required';

  const handleUserNameChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setForm((form) => ({ ...form, username: event.target.value }));
    },
    [],
  );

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

  const handleRoleChange = useCallback(
    (event: React.ChangeEvent<HTMLSelectElement>) => {
      setForm((form) => ({ ...form, role: event.target.value as Role }));
    },
    [],
  );

  const handleUserNameBlur = useCallback(() => {
    setTouched((touched) => ({ ...touched, username: true }));
  }, []);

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
        onSubmit(form);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to register user.',
        );
      } finally {
        setLoading(false);
      }
    },
    [navigate, form, isValid],
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-md p-6 border border-[var(--ts-color-border)] rounded-lg bg-[var(--ts-color-surface)] shadow-sm space-y-5"
    >
      <h2 className="text-xl font-semibold text-[var(--ts-color-text)]">
        {title}
      </h2>

      <div className="space-y-2">
        <label
          htmlFor="register-user-name"
          className="text-sm font-medium text-[var(--ts-color-text-muted)]"
        >
          User name
        </label>

        <InputText
          id="register-user-name"
          data-testid="register-user-name"
          autoComplete="username"
          value={form.username}
          onChange={handleUserNameChange}
          onBlur={handleUserNameBlur}
          disabled={loading}
          isInvalid={showUserNameError}
        />

        {showUserNameError && (
          <p
            data-testid="register-user-name-error"
            className="text-xs text-[var(--ts-color-danger)]"
          >
            {userNameErrorMessage}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <label
          htmlFor="register-user-email"
          className="text-sm font-medium text-[var(--ts-color-text-muted)]"
        >
          Email
        </label>
        <InputText
          id="register-user-email"
          data-testid="register-user-email"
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
            data-testid="register-user-email-error"
            className="text-xs text-[var(--ts-color-danger)]"
          >
            {emailErrorMessage}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <label
          htmlFor="register-user-password"
          className="text-sm font-medium text-[var(--ts-color-text-muted)]"
        >
          Password
        </label>
        <InputText
          id="register-user-password"
          data-testid="register-user-password"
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
            data-testid="register-user-password-error"
            className="text-xs text-[var(--ts-color-danger)]"
          >
            {passwordErrorMessage}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <label
          htmlFor="register-user-first-name"
          className="text-sm font-medium text-[var(--ts-color-text-muted)]"
        >
          First name
        </label>
        <InputText
          id="register-user-first-name"
          data-testid="register-user-first-name"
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
            data-testid="register-user-first-name-error"
            className="text-xs text-[var(--ts-color-danger)]"
          >
            {firstNameErrorMessage}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <label
          htmlFor="register-user-last-name"
          className="text-sm font-medium text-[var(--ts-color-text-muted)]"
        >
          Last name
        </label>
        <InputText
          id="register-user-last-name"
          data-testid="register-user-last-name"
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
            data-testid="register-user-last-name-error"
            className="text-xs text-[var(--ts-color-danger)]"
          >
            {lastNameErrorMessage}
          </p>
        )}
      </div>

      {editRole && (
        <div className="space-y-2">
          <label
            htmlFor="register-user-role"
            className="text-sm font-medium text-[var(--ts-color-text-muted)]"
          >
            Role
          </label>
          <select
            id="register-user-role"
            data-testid="register-user-role"
            value={form.role}
            onChange={handleRoleChange}
            disabled={loading}
            className="w-full rounded border border-[var(--ts-color-border)] bg-[var(--ts-color-surface)] px-3 py-1.5 text-sm text-[var(--ts-color-text)]"
          >
            <option value="USER">User</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
      )}

      {error && (
        <p
          data-testid="register-user-error"
          role="alert"
          className="text-xs text-[var(--ts-color-danger)] bg-[var(--ts-color-danger)]/10 border border-[var(--ts-color-danger)]/30 rounded p-3"
        >
          {error}
        </p>
      )}

      <div className="flex items-center justify-between">
        <Button
          data-testid="register-user-submit"
          type="submit"
          variant="primary"
          disabled={loading || !isValid}
        >
          {loading ? 'Registering…' : 'Register'}
        </Button>
        {footer}
      </div>
    </form>
  );
};
