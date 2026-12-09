import { useNavigate } from 'react-router-dom';
import { apiClient } from '@api/client';
import type { SignupResponse } from '@modules/auth/_types';

import { RegisterUserForm, type RegisterUserFormData } from '../_ui';

export const SignupPage = () => {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <RegisterUserForm
        editRole={false}
        onSubmit={async (form: RegisterUserFormData) => {
          const response = await apiClient.post<SignupResponse>(
            '/auth/signup',
            {
              username: form.username,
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
        }}
      />
    </div>
  );
};

SignupPage.displayName = 'SignupPage';
